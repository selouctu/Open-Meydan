# Talk format

A talk is one folder with a `talk.json`, an optional `assets/` folder for images and an optional `material/` folder
for files only the admin can download (handouts, answer keys, a script).

```
talks/my-talk/
  talk.json
  assets/
    team.jpg
  material/
    handout.pdf
```

Start the server with it:

```bash
TALK=talks/my-talk MEYDAN_KEY=choose-a-secret node server.js
```

## Top level

| Field        | Meaning                                                                          | Default            |
|--------------|----------------------------------------------------------------------------------|--------------------|
| `title`      | Name of the talk, also used on the title slide                                   |                    |
| `speaker`    | Your name, shown on the title slide                                              |                    |
| `lang`       | Interface language for stage, phones and presenter tools: `en`, `de` or `tr`     | `en`               |
| `theme`      | Starting world: `pixel` (night), `meydan`, `gameboy`, `classic` or `business`    | `pixel`            |
| `sound`      | Stage sounds on or off at the start                                              | `true`             |
| `animations` | Transitions, confetti and counting numbers at the start                          | `true`             |
| `names`      | Names above the characters: `off`, `some` (when there is room) or `all`          | `some`             |
| `joinUrl`    | Address shown on the stage and in the QR code                                    | the server address |
| `characters` | Ready-made characters people can pick on the phone, see below                    |                    |
| `exam`       | An online exam, see below                                                        |                    |
| `noindex`    | `true` hides every page from search engines                                      | `false`            |
| `privacy`    | One extra paragraph for the privacy page (`/privacy`)                            |                    |
| `imprint`    | Link to your imprint, shown on the privacy page                                  |                    |
| `slides`     | List of slides, see below                                                        |                    |

You can switch the world, names, animations, crowd size and every sound group live from the remote.

## Fields every slide understands

| Field     | Meaning                                                                                    |
|-----------|--------------------------------------------------------------------------------------------|
| `type`    | One of the types below                                                                     |
| `eyebrow` | Small label above the heading                                                              |
| `notes`   | Speaker notes. Only the remote and the prompter see them, never the phones or the stage    |
| `extra`   | Extra questions for discussion, a list of strings. Shown in the prompter (key E) and remote |

## Slide types

### Content

```json
{ "type": "title", "title": "Make the room talk back", "subtitle": "…" }
{ "type": "chapter", "title": "The game", "subtitle": "Quiz, guess, pull" }
{ "type": "text", "title": "Three things", "points": ["One", "Two", "Three"] }
{ "type": "image", "src": "team.jpg", "caption": "…", "alt": "…" }
{ "type": "end", "title": "Thank you", "subtitle": "…", "link": "https://…" }
```

A `text` slide reveals one point per click. `image` takes a file from `assets/` or a full URL.

A `chapter` turns your talk into a game: every chapter is a level. The chapter slide shows a level map with the way so far,
and a small badge with the level stays in the corner of every following slide. On these calm slides people can make their
character wave or jump from the phone.

### Interactions

Each interaction has steps. Every click on the remote moves to the next step.

| Type          | Steps                        | What happens                                                        |
|---------------|------------------------------|---------------------------------------------------------------------|
| `poll`        | open, reveal (+ spotlight)   | People walk under the option they chose. The bar chart is made of people. |
| `quiz`        | open, reveal (+ spotlight)   | Like a poll with a right answer. Counts for the leaderboard.        |
| `scale`       | open, reveal (+ spotlight)   | Everyone stands above a number. The reveal drops the average.       |
| `estimate`    | open, reveal (+ spotlight)   | Everyone types a number. The reveal lines people up along their guesses, drops the true value and names the three closest. |
| `applause`    | ready, go, result            | Everyone taps. A meter shows how loud the room is.                  |
| `tug`         | teams, go, result            | Pick a side, then tap to pull the rope.                             |
| `words`       | open                         | Up to three words each. Common words grow, similar spellings and small typos count together. |
| `qa`          | open                         | Questions from phones, voted up by the room, pinned or hidden from the remote. |
| `reflect`     | open                         | A private question. What people write stays on their phones, the stage only counts who is done. |
| `timer`       | ready, run                   | Big countdown for group work.                                       |
| `leaderboard` | show                         | Podium for the quiz results, for the whole talk or one chapter.     |

```json
{ "type": "poll", "question": "Where are you from?", "options": ["North", "South", "East", "West"], "spotlight": true }

{ "type": "quiz", "question": "What does meydan mean?", "options": ["Coffee", "Square", "Drum"],
  "correct": 1, "explain": "Shown after the reveal.", "seconds": 20, "spotlight": true }

{ "type": "scale", "question": "How tired are you?", "min": 0, "max": 10, "labels": ["Fresh", "Exhausted"] }

{ "type": "estimate", "question": "How tall is the Burj Khalifa?", "subtitle": "Dubai, 2010",
  "answer": 828, "unit": "m", "min": 0, "max": 5000, "explain": "Shown after the reveal.", "spotlight": true }

{ "type": "applause", "title": "Give it up for our hosts", "seconds": 10 }

{ "type": "tug", "question": "Tea or coffee?", "teams": ["Tea", "Coffee"], "seconds": 15 }

{ "type": "words", "question": "One word for today", "max": 3 }

{ "type": "qa", "title": "Your questions", "anonymous": true }

{ "type": "reflect", "question": "What will you do differently tomorrow?", "placeholder": "Nobody sees this.",
  "options": ["Start", "Stop", "Keep"], "write": true }

{ "type": "timer", "title": "Discuss with your neighbour", "seconds": 120 }

{ "type": "leaderboard", "title": "Who knew the most in this level?", "scope": "chapter" }
```

- `seconds` on a `poll`, `quiz`, `scale` or `estimate` makes it a quick round: the answer clock starts by itself and late answers bounce.
  Without it you can still start a clock (15, 30, 60, 90 s) or close the voting from the remote or the prompter.
- `spotlight: true` adds a step after the reveal that draws one person: a correct answer in a quiz, the closest guess in an estimate,
  anyone who answered in a poll or scale. Only people who allowed it on their phone are drawn. You can draw again from the remote,
  or line up a person for the next draw in the people list (it still looks like chance).
- Solutions (`correct`, `answer`, `explain`), `notes` and `extra` never reach the phones or the public stage before the reveal.
- `anonymous: true` on `qa` hides the names next to the questions.
- `reflect`: `options` lets people pick one, `write` (default `true`) gives them a text box. Both stay on the phone.

## Ready-made characters

People can pick one and change it afterwards. A look is a handful of numbers, see `public/shared/figur.js`
(`h` skin, `f` hair, `c` hair colour, `k` colour of the clothes, `x` headwear and glasses, `s` shoes, `b` beard, `e` extra colour,
`g` kind of clothes, `a` something to hold).

```json
"characters": [
  { "name": "The Speaker", "look": { "h": 2, "f": 0, "c": 0, "k": 2, "x": 0, "s": 1, "b": 0, "e": 3, "g": 4, "a": 0 } },
  { "name": "The Sultan",  "look": { "h": 2, "f": 0, "c": 1, "k": 6, "x": 9, "s": 1, "b": 1, "e": 5, "g": 1, "a": 0 } }
]
```

## Online exam

Multiple choice on the phones at `/exam`, for schools, trainings and workshops. You open and close it from the admin page
or the remote. Points show right after handing in, the solutions with explanations once you close it.
The admin page shows every hand-in and a report you can save as a PDF: average, distribution, and which questions are worth another look.

```json
"exam": {
  "title": "Pop quiz",
  "intro": "Four questions about today. Ten minutes.",
  "minutes": 10,
  "questions": [
    { "q": "What does meydan mean?", "options": ["Coffee", "Square", "Drum"], "correct": 1, "explain": "The open square of a city." }
  ]
}
```

If you change the questions, older hand-ins are kept but no longer shown.

## Leaderboard rules

One point per correct quiz answer. Ties go to whoever answered faster.
Only quizzes that were actually shown count. With `"scope": "chapter"` only the quizzes of the current chapter count.
Correct answers also show on the characters: stars above them on calm slides, a golden glow from three, a crown from four.

## Tips

- Keep options short. Four options fit best.
- Put a poll in the first two minutes. Once people have their character on stage, they stay in.
- The applause meter works best right after a guest or a story, not as an opener.
- Rehearse with a test audience: add 30 people in the remote under People, they vote, clap and ask on their own.
- Test the room Wi-Fi. Phones need to reach the server, the stage only needs a browser.
- Set `DATA_DIR`. Then a restart or an update in the middle of the talk costs nobody their place, and the stage carries on where it was.
