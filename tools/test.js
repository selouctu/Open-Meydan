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
console.log('All checks passed (' + room.steps.length + ' steps, ' + talk.slides.length + ' slides).');
