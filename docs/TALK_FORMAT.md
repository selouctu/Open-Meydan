# Talk format

A talk is one folder with a `talk.json` and an optional `assets/` folder for images.

```
talks/my-talk/
  talk.json
  assets/
    team.jpg
```

Start the server with it:

```bash
TALK=talks/my-talk MEYDAN_KEY=choose-a-secret node server.js
```

## Top level

| Field     | Meaning                                                                 | Default            |
|-----------|-------------------------------------------------------------------------|--------------------|
| `title`   | Name of the talk, also used on the title slide                          |                    |
| `speaker` | Your name, shown on the title slide                                     |                    |
| `lang`    | Interface language for stage and phones: `en` or `de`                   | `en`               |
| `theme`   | Starting world: `pixel` (night), `meydan`, `gameboy`, `classic`, `reddot` or `business` | `pixel` |
| `sound`   | Stage sounds on or off at the start                                      | `true`             |
| `joinUrl` | Address shown on the stage and in the QR code                            | the server address |
| `slides`  | List of slides, see below                                               |                    |

You can switch the world and the sound live from the remote.

## Fields every slide understands

| Field     | Meaning                                                    |
|-----------|------------------------------------------------------------|
| `type`    | One of the types below                                     |
| `eyebrow` | Small label above the heading                              |
| `notes`   | Speaker notes. Only the remote sees them, never the phones |

## Slide types

### Content

```json
{ "type": "title", "title": "Make the room talk back", "subtitle": "…" }
{ "type": "text", "title": "Three things", "points": ["One", "Two", "Three"] }
{ "type": "image", "src": "team.jpg", "caption": "…", "alt": "…" }
{ "type": "end", "title": "Thank you", "subtitle": "…", "link": "https://…" }
```

A `text` slide reveals one point per click. `image` takes a file from `assets/` or a full URL.

### Interactions

Each interaction has steps. Every click on the remote moves to the next step.

| Type          | Steps                        | What happens                                                        |
|---------------|------------------------------|---------------------------------------------------------------------|
| `poll`        | open, reveal (+ spotlight)   | People walk under the option they chose. The bar chart is made of people. |
| `quiz`        | open, reveal (+ spotlight)   | Like a poll with a right answer. Counts for the leaderboard.        |
| `scale`       | open, reveal (+ spotlight)   | Everyone stands above a number. The reveal drops the average.       |
| `applause`    | ready, go, result            | Everyone taps. A meter shows how loud the room is.                  |
| `tug`         | teams, go, result            | Pick a side, then tap to pull the rope.                             |
| `words`       | open                         | Up to three words each. Common words grow.                          |
| `qa`          | open                         | Questions from phones, voted up by the room, pinned from the remote.|
| `timer`       | ready, run                   | Big countdown for group work.                                       |
| `leaderboard` | show                         | Podium for the quiz results.                                        |

```json
{ "type": "poll", "question": "Where are you from?", "options": ["North", "South", "East", "West"], "spotlight": true }

{ "type": "quiz", "question": "What does meydan mean?", "options": ["Coffee", "Square", "Drum"],
  "correct": 1, "explain": "Shown after the reveal.", "spotlight": true }

{ "type": "scale", "question": "How tired are you?", "min": 0, "max": 10, "labels": ["Fresh", "Exhausted"] }

{ "type": "applause", "title": "Give it up for our hosts", "seconds": 10 }

{ "type": "tug", "question": "Tea or coffee?", "teams": ["Tea", "Coffee"], "seconds": 15 }

{ "type": "words", "question": "One word for today", "max": 3 }

{ "type": "qa", "title": "Your questions" }

{ "type": "timer", "title": "Discuss with your neighbour", "seconds": 120 }

{ "type": "leaderboard", "title": "Who knew the most?" }
```

`spotlight: true` adds a step after the reveal that draws one person:
a correct answer in a quiz, anyone who answered in a poll or scale. You can also draw again from the remote.

## Leaderboard rules

One point per correct quiz answer. Ties go to whoever answered faster.
Only quizzes that were actually shown count.

## Tips

- Keep options short. Four options fit best.
- Put a poll in the first two minutes. Once people have their character on stage, they stay in.
- The applause meter works best right after a guest or a story, not as an opener.
- Test the room Wi-Fi. Phones need to reach the server, the stage only needs a browser.
