# Changelog

## 2.0.0

Everything from two real events went back into the open version: a 45-minute talk at a hackathon and a four-hour lesson with a youth group.

**New ways to take part**
- Estimate: everyone types a number, the reveal lines people up along their guesses, drops the true value and names the three closest.
- Reflection: a private question. What people write stays on their phone, the stage only counts who is done.
- Chapters as levels: a level map, a level badge on every slide, a leaderboard per chapter.
- Quick rounds: `seconds` on any vote starts a clock by itself. Late answers bounce.
- Wave and jump from the phone on calm slides.
- Online exam at `/exam` with a clock, a progress bar, points right away, solutions after closing and a printable report.
- Anonymous questions, hiding questions, word clouds that merge spellings and small typos.

**For the speaker**
- Prompter for the laptop: big notes, extra questions, next step, live stage copy, three clocks, keyboard and clicker.
- New remote with tabs: now, steps, people, room. Answer clocks, close votes, skip slides, redraw, live results.
- People list: hide names, never draw, line someone up for the next draw, remove and let back in.
- Test audience on the server: add 10, 30 or 100 people who take part by themselves.
- Admin login with password, signed sessions, password change, material downloads.
- Live view at `/live`, an open stage view without controls, warnings for blocked sound or a missing stage.
- Names on stage (off, some, all), crowd size, animations and six sound groups, all live.

**On the phone**
- A real character builder: ten categories with pictures, five kinds of clothes, twelve headwear and glasses, beard or moustache, something to hold.
- Ready-made characters from `talk.json`, opt-in for the spotlight, stars and a crown for right answers.

**Under the hood**
- `DATA_DIR` keeps people, answers, the current step, the exam and logins across restarts and updates.
- Solutions, notes and extra questions stay on the server until the reveal. The public stage only sees anonymous ids.
- Self-healing live connections, server-side pace, graceful shutdown.
- Word filter now also covers Turkish. Fixed overlapping words in the word cloud.
- Shared simulated audience for the demo and rehearsals, many more tests (`npm test`).

## 1.0.0

First release: ten interactions, five worlds, remote, browser demo.
