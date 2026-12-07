#!/usr/bin/env node
/* Plays a whole talk through the room logic and checks the results. node tools/test.js */
'use strict';
const assert = require('node:assert');
const Core = require('../public/shared/core.js');
const Filter = require('../public/shared/filter.js');
const talk = require('../talks/demo/talk.json');
let t = 1000;
const room = Core.createRoom(talk, { filter: Filter, now: () => t });
const at = (type, phase, nth = 0) => room.steps.filter((s) => talk.slides[s.si].type === type && s.phase === phase)[nth];
const go = (st) => { room.cmd('goto', st.i); return st.si; };

assert.deepEqual(room.join('abc', 'Ayşe', {}), { ok: false, error: 'id' });
assert.equal(room.join('aaaaaa1', 'x', {}).error, 'name');
assert.equal(room.join('aaaaaa1', 'Fuck', {}).error, 'name');
['Ayşe', 'Jonas', 'Mei', 'Omar'].forEach((n, i) => assert.ok(room.join('person' + i, n, { h: i }).ok));

let si = go(at('poll', 'open'));
assert.ok(room.answer('person0', si, 1).ok); assert.ok(room.answer('person1', si, 1).ok); assert.ok(room.answer('person2', si, 0).ok);
assert.equal(room.answer('person3', si, 9).ok, false);
assert.deepEqual(room.snapshot('phone').live.tally, [1, 2, 0, 0]);
go(at('poll', 'spotlight')); assert.ok(['person0', 'person1', 'person2'].includes(room.R.spotlight.id));

si = go(at('scale', 'open')); [2, 4, 9].forEach((v, i) => room.answer('person' + i, si, v));
assert.equal(room.snapshot('phone').live.stats.avg, 5);

si = go(at('quiz', 'open'));
t += 800; room.answer('person2', si, talk.slides[si].correct); t += 400; room.answer('person0', si, talk.slides[si].correct); room.answer('person1', si, 0);

si = go(at('applause', 'go')); room.tap('person0', si, 5); room.tap('person1', si, 50);
assert.equal(room.snapshot('phone').live.total, 30);
t += 60000; assert.equal(room.tap('person0', si, 3).ok, false, 'no taps after the time is up');

si = go(at('tug', 'teams')); room.pickTeam('person0', si, 0); room.pickTeam('person1', si, 1);
go(at('tug', 'go')); room.tap('person0', si, 4); room.tap('person1', si, 6); room.tap('person2', si, 2);
const tug = room.snapshot('phone').live; assert.equal(tug.pull[0] + tug.pull[1], 12);

si = go(at('words', 'open')); room.words('person0', si, ['Clear', 'bold']); room.words('person1', si, ['clear', 'fuck']);
assert.deepEqual(room.snapshot('phone').live.words.map((w) => [w.w, w.n]), [['Clear', 2], ['bold', 1]]);

si = go(at('qa', 'open')); const q = room.ask('person0', si, 'Can I use my own slides?'); assert.ok(q.ok);
room.upvote('person1', si, q.qid); room.upvote('person2', si, q.qid); room.cmd('pin', q.qid);
assert.equal(room.snapshot('phone').live.items[0].votes, 3); assert.equal(room.snapshot('phone').live.pinned, q.qid);

go(at('leaderboard', 'show'));
const rank = room.snapshot('stage').rank.list;
assert.equal(rank[0].name, 'Mei', 'faster correct answer wins the tie'); assert.equal(rank[1].name, 'Ayşe');
assert.ok(!('notes' in JSON.parse(JSON.stringify(room.snapshot('phone')))));

// ---------- 2.0 ----------
const Core2 = Core;
// Phones and the public stage never see solutions or notes before the reveal
const pub = Core2.publicTalk(talk);
assert.ok(pub.slides.every((x) => x.correct == null && x.answer == null && x.notes == null && x.explain == null), 'public talk has no solutions');
assert.ok(!pub.exam, 'public talk has no exam');
si = go(at('quiz', 'open')); assert.equal(room.snapshot('phone').key, null, 'no solution while open');
assert.equal(room.snapshot('remote').key.correct, talk.slides[si].correct, 'remote sees the solution');
go(at('quiz', 'reveal')); assert.equal(room.snapshot('phone').key.correct, talk.slides[si].correct, 'solution after reveal');

// Quick round: the clock starts by itself, late answers bounce
si = go(at('quiz', 'open', 0)); room.cmd('timerstop'); room.cmd('timer', 10); t += 12000;
assert.equal(room.answer('person3', si, 1).ok, false, 'no answers after the clock');
room.cmd('timerstop'); assert.ok(room.answer('person3', si, 1).ok); room.cmd('close'); assert.equal(room.answer('person3', si, 0).ok, false, 'closed by hand');

// Estimate: closest guess, median, and the spotlight draws the closest
si = go(at('estimate', 'open')); const truth = talk.slides[si].answer;
room.answer('person0', si, truth + 300); room.answer('person1', si, truth - 5); room.answer('person2', si, truth * 3);
assert.equal(room.snapshot('phone').live.closest, undefined, 'no closest list while open');
go(at('estimate', 'reveal')); const es = room.snapshot('phone').live;
assert.equal(es.closest[0].id, 'person1'); assert.equal(es.stats.median, truth + 300);
go(at('estimate', 'spotlight')); assert.equal(room.R.spotlight.id, 'person1', 'closest guess wins the draw');

// Reflection: only "done" reaches the room
si = go(at('reflect', 'open')); assert.ok(room.done('person0', si).ok); assert.equal(room.snapshot('stage').live.done, 1);

// Chapters
go(at('chapter', 'show', 1)); const ch = room.snapshot('phone').chapter; assert.equal(ch.k, 1); assert.equal(ch.n, 3);

// Leaderboard per chapter only counts the quizzes of that chapter
go(at('leaderboard', 'show')); assert.ok(room.snapshot('stage').rank.of >= 1);

// People: hide names, never draw, line someone up, remove and let back in
room.cmd('hide', 'person0'); assert.equal(room.snapshot('stage').people.find((p) => p.id === 'person0').name, undefined);
room.cmd('hide', 'person0'); assert.equal(room.person('person0').name, 'Ayşe');
si = go(at('poll', 'open')); room.cmd('force', 'person3'); go(at('poll', 'spotlight')); assert.equal(room.R.spotlight.id, 'person3', 'lined up for the draw');
room.cmd('nodraw', 'person0'); room.cmd('nodraw', 'person1'); room.cmd('nodraw', 'person2'); room.setOpt('person3', false); room.cmd('draw');
assert.ok(room.R.spotlight.none, 'nobody who does not want to be drawn');
room.cmd('kick', 'person2'); assert.equal(room.join('person2', 'Mei', {}).error, 'removed'); room.cmd('unban', 'person2'); assert.ok(room.join('person2', 'Mei', {}).ok);

// Waving only on calm slides, and not too often
go(at('title', 'show')); assert.ok(room.emote('person0', 'wave').ok); assert.equal(room.emote('person0', 'wave').ok, false); t += 3000; assert.ok(room.emote('person0', 'cheer').ok);
go(at('poll', 'open')); t += 3000; assert.equal(room.emote('person0', 'wave').ok, false);

// Word cloud merges spellings and small typos
si = go(at('words', 'open')); room.words('person0', si, ['Geschichte']); room.words('person1', si, ['Geschichten']); room.words('person2', si, ['geschichte']);
assert.equal(room.snapshot('phone').live.words[0].n, 3);

// Save and restore
const saved = JSON.parse(JSON.stringify(room.save()));
const room2 = Core.createRoom(talk, { filter: Filter, now: () => t }); room2.load(saved);
assert.equal(room2.R.cur, room.R.cur); assert.equal(room2.R.people.size, room.R.people.size); assert.equal(room2.R.banned.size, room.R.banned.size);
const other = JSON.parse(JSON.stringify(talk)); other.slides.pop();
const room3 = Core.createRoom(other, { filter: Filter }); room3.load(saved); assert.equal(room3.R.cur, 0, 'a changed talk starts at the beginning'); assert.equal(room3.R.people.size, room.R.people.size);

// Test audience takes part
require('../public/shared/figur.js');
const room4 = Core.createRoom(talk, { filter: Filter }), crowd = require('../public/shared/crowd.js').Crowd(room4, globalThis.Figur.random);
for (let i = 0; i < 20; i++) crowd.add();
room4.cmd('goto', room4.steps.findIndex((x) => talk.slides[x.si].type === 'poll' && x.phase === 'open'));
for (let i = 0; i < 80; i++) crowd.tick();
assert.ok(room4.snapshot('phone').live.tally.reduce((a, b) => a + b, 0) > 10, 'bots vote');
crowd.remove(); assert.equal(room4.R.people.size, 0);

// Exam
const exam = require('../lib/exam.js').create(talk.exam, { filter: Filter });
assert.equal(exam.submit('person0', { v: 'x' }).error, 'closed'); exam.cmd('open');
const v = exam.view('person0').v;
const r1 = exam.submit('person0', { v, name: 'Ayşe', a: talk.exam.questions.map((x) => x.correct) }); assert.equal(r1.score, talk.exam.questions.length);
assert.equal(exam.submit('person0', { v, name: 'Ayşe', a: [] }).error, 'done', 'one hand-in per phone');
assert.equal(exam.view('person0').me.review, undefined, 'no solutions while open'); exam.cmd('close'); assert.ok(exam.view('person0').me.review.length);
assert.equal(exam.report().n, 1);

console.log('All checks passed (' + room.steps.length + ' steps, ' + talk.slides.length + ' slides).');
