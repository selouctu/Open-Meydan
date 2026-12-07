<h1 align="center">Open Meydan</h1>

<p align="center"><b>Make the room talk back.</b><br>
Every person in the audience walks onto your stage as their own pixel character.<br>
When they vote, they walk under their answer. The bar chart is made of people.</p>

<p align="center">
  <a href="https://start.selimucar.de/open-meydan/demo/"><b>▶ Try the demo in your browser</b></a> ·
  <a href="#run-it">Run it</a> ·
  <a href="docs/TALK_FORMAT.md">Write your talk</a> ·
  <a href="CHANGELOG.md">What’s new in 2.0</a>
</p>

<p align="center">
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-f9c623">
  <img alt="Node 18 or newer" src="https://img.shields.io/badge/node-%E2%89%A5%2018-4be08a">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-ff5fa2">
  <img alt="English, German, Turkish" src="https://img.shields.io/badge/languages-EN%20·%20DE%20·%20TR-4fc3f7">
</p>

<p align="center"><img src="docs/img/poll.gif" alt="People walk under their answer on a live poll" width="800"></p>

> A *meydan* is the open square in the middle of town. You find one in Istanbul, Tehran, Cairo and Sarajevo.
> It is where people meet, argue, trade and celebrate. This tool turns your audience into one.

Open Meydan is a free, self-hosted tool for live talks, lessons and workshops. People scan a QR code, build a character on
their phone and that character walks onto your stage. From then on the room is part of the show. It grew out of real talks
in front of students, young people and conference crowds, and everything here was used on stage first.

**One small Node server. No dependencies, no build step, no database, no accounts, no tracking.**

## What you get

### Fourteen ways to take part

| | |
|---|---|
| **Poll** | People walk under the option they chose |
| **Quiz** | Right answers cheer, the reveal explains, points go to the leaderboard. Optional quick round with a clock |
| **Estimate** | Everyone types a number. The reveal lines people up along their guesses, drops the true value and names the three closest |
| **Scale** | Everyone stands above a number from 0 to 10, the reveal drops the average |
| **Word cloud** | Up to three words each. Common words grow, and *Geschichte*, *Geschichten* and *Gesichte* count as one |
| **Questions** | Sent from phones, voted up by the room, pinned or hidden by you. Can be anonymous |
| **Reflection** | A private question. What people write never leaves their phone, the stage only counts who is done |
| **Applause meter** | Everyone taps, the meter shows how loud the room is |
| **Tug of war** | Pick a side, then tap to pull the rope |
| **Spotlight** | Draws one person: a right answer, the closest guess, or anyone who took part. Only people who said yes |
| **Wave and jump** | On calm slides people make their character wave or jump on the big screen |
| **Timer** | Big countdown for group work |
| **Leaderboard** | Podium for the whole talk or for one chapter. Same score: the faster one wins |
| **Online exam** | Multiple choice on the phones with a clock, points right away, solutions after you close it, a report as PDF |

### Chapters as levels

Put a `chapter` slide between the parts of your talk and it becomes a game: a level map shows the way so far,
a badge in the corner shows the level on every slide, and the leaderboard can count one level at a time.

| Level map | Estimate |
|---|---|
| ![Chapter slide with a level map](docs/img/chapter-night.jpg) | ![Estimate reveal: people stand along their guesses](docs/img/estimate-night.jpg) |
| **Quick round** | **Leaderboard of one level** |
| ![Quiz in the business world](docs/img/quiz-business.jpg) | ![Podium with stars above the winners](docs/img/leaderboard-meydan.jpg) |

### Five worlds, one crowd

Switch live from the remote: a starry **Night**, the **Meydan** at dusk, four shades of **Game Boy** green,
white **Classic** slides and calm **Business** navy. The crowd stays the same pixel characters, everything people have to read is set in a plain, clear font.

| Meydan | Game Boy | Classic |
|---|---|---|
| ![Tug of war in the meydan world](docs/img/tug-meydan.jpg) | ![Scale in the Game Boy world](docs/img/scale-gameboy.jpg) | ![Quiz in the classic world](docs/img/quiz-classic.jpg) |
| **Night** | **Classic** | **Meydan** |
| ![Word cloud](docs/img/words-night.jpg) | ![Private reflection: only the count shows](docs/img/reflect-classic.jpg) | ![Poll result](docs/img/poll-meydan.jpg) |

### On the phone

![Phone screens: character builder, poll, estimate, quick round, reflection, place on the leaderboard](docs/img/phones.png)

- **A real character builder**: ten categories with pictures, from hoodie to kaftan, cap to fez, glasses, beard, something to hold.
  Ready-made characters you define in `talk.json`, and a dice for the undecided.
- **No login.** A first name, filtered for insults in English, German and Turkish. A random id on the phone keeps people in the room when they reload.
- **People decide** whether they may be drawn by the spotlight.
- **Stars and a crown** for right answers, a golden glow from three. A countdown on timed questions. The phone buzzes when you are drawn.

### For you as the speaker

![Prompter on the laptop, remote on the phone with live results and the people list](docs/img/presenter.jpg)

| | |
|---|---|
| **Prompter** | A tab for your laptop: big notes, extra questions (key E), what comes next, a live copy of the stage, talk time, slide time and the clock. Works with any presenter clicker |
| **Remote** | Your phone: next and back, jump anywhere, skip a slide, live results, answer clocks (15 to 90 s), close a vote, draw and redraw, pin and hide questions |
| **People** | Search, hide a name, never draw someone, line someone up for the next draw (it still looks like chance), remove and let back in |
| **Room** | World, names on stage (off, some, all), crowd size, animations, sound and six sound groups, black screen, exam, back to the start |
| **Test audience** | Add 10, 30 or 100 people who vote, clap, pull, write words and ask questions on their own. Rehearse the whole talk alone |
| **Admin page** | Log in once with a password, then stage, prompter and remote open without keys in the address. Change the password there. Download your material |
| **Live view** | `/live` follows the stage for people watching from elsewhere. It never steers and never sees the phones' ids |
| **Sound check** | The remote warns you when the stage browser blocks sound or when no stage is connected |

### Built to survive a real event

- **Restarts cost nothing.** With `DATA_DIR`, people, answers, the step you were on and the exam survive restarts and updates. Admin logins too.
- **Self-healing connections.** Phones, stage and remote reconnect by themselves after a dead Wi-Fi or a sleeping screen.
- **The server keeps the pace.** The remote steers even when no stage is open. Several stages and a prompter stay in sync.
- **No peeking.** Solutions, notes and extra questions never reach the phones or the public stage before the reveal.
  Phone ids are the phones' passwords and never leave the server; the stage only sees anonymous ids.
- **Safe by default.** Strict Content Security Policy, signed sessions, login rate limits, same-origin checks, a word filter,
  `MEYDAN_NOINDEX=1` to hide everything from search engines, and a short privacy page at `/privacy`.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install.

```bash
git clone https://github.com/selouctu/Open-Meydan.git
cd Open-Meydan
MEYDAN_KEY=choose-a-secret MEYDAN_PASSWORD=choose-a-password DATA_DIR=data node server.js
```

Then open:

| Screen | Address | Who |
|---|---|---|
| Admin | `http://localhost:3000/admin` | You. Log in, then open everything else from there |
| Stage | `http://localhost:3000/stage` | Projector or big screen. `F` for fullscreen |
| Prompter | `http://localhost:3000/prompter` | Your laptop |
| Remote | `http://localhost:3000/remote` | Your phone |
| Audience | `http://localhost:3000/` | Everyone else (shown as QR code on the stage) |
| Live view | `http://localhost:3000/live` | People watching from elsewhere |
| Exam | `http://localhost:3000/exam` | Everyone, when you open the exam |

Without logging in, add the key to the address instead: `/remote#k=choose-a-secret`.
The stage without key or login is a view only.

For a real talk, run it on a server the audience can reach, behind a reverse proxy with HTTPS. With Docker:

```bash
docker compose up -d
```

### Settings

| Variable | Meaning | Default |
|---|---|---|
| `MEYDAN_KEY` | Presenter key. Without it, a random one is printed at start | random |
| `MEYDAN_PASSWORD` | Password for `/admin`. You can also log in with the key | none |
| `MEYDAN_PASSWORD_HASH` | The same as a hash, so the password is not in your config: `npm run hash-password -- "…"` | none |
| `DATA_DIR` | Folder that keeps the room, the exam and the admin password across restarts | memory only |
| `TALK` | Folder with your `talk.json` | `talks/demo` |
| `PORT` | Port | `3000` |
| `MAX_PEOPLE` | How many people can join | `500` |
| `MEYDAN_NOINDEX` | `1` hides every page from search engines | off |

If you put it behind nginx, turn off response buffering for `/api/events` so live updates arrive instantly.

## Write your talk

A talk is one JSON file. Copy `talks/demo`, change the slides, start the server with `TALK=talks/my-talk`.

```json
{
  "title": "Make the room talk back",
  "speaker": "Your name",
  "lang": "en",
  "theme": "meydan",
  "slides": [
    { "type": "title", "title": "Make the room talk back" },
    { "type": "chapter", "title": "Warm-up" },
    { "type": "poll", "question": "Where are you from?", "options": ["North", "South", "East", "West"], "spotlight": true,
      "notes": "Only you see this.", "extra": ["A follow-up question for the discussion"] },
    { "type": "estimate", "question": "How tall is the Burj Khalifa?", "answer": 828, "unit": "m" },
    { "type": "quiz", "question": "What does meydan mean?", "options": ["Coffee", "Square", "Drum"], "correct": 1, "seconds": 20 },
    { "type": "reflect", "question": "What will you do differently tomorrow?" },
    { "type": "leaderboard", "title": "Who knew the most?" },
    { "type": "end", "title": "Thank you", "link": "https://example.com" }
  ]
}
```

All slide types, ready-made characters and the online exam: [docs/TALK_FORMAT.md](docs/TALK_FORMAT.md).
The whole interface speaks English, German and Turkish (`"lang": "en"`, `"de"` or `"tr"`), and the demo talk comes in all three.

## Keyboard

| Key | Stage | Prompter |
|---|---|---|
| Right, Space, Page Down | Next | Next |
| Left, Page Up | Back | Back |
| B | Black screen | Black screen |
| D | Spotlight draw | Spotlight draw |
| T | Next world | |
| S | Sound on this screen | |
| F | Fullscreen | |
| E | | Extra questions |
| C | | Close the vote |
| + and − | | Text size |

Most presenter clickers send Page Down and Page Up, so they work too. The stage steers only when you are logged in or have the key in the address.

## How it works

One small Node server, no framework, no build step. The room logic is a single state machine in
`public/shared/core.js`. The server runs it for live talks, and the browser demo runs the very same file with
a simulated audience from `public/shared/crowd.js`, which is also your test audience on the server.
Phones, stages and presenter tools get updates over Server-Sent Events. Sounds are synthesised with the Web Audio API, there are no audio files.

```
server.js                HTTP, live updates, saving, public ids
lib/admin.js             login, admin pages, exam report, privacy page
lib/exam.js              online exam
public/shared/core.js    the room: steps, answers, scores, spotlight, people
public/shared/crowd.js   simulated audience (demo and rehearsal)
public/shared/figur.js   the pixel characters
public/stage.*           big screen and live view
public/phone.*           audience
public/remote.*          presenter phone
public/prompter.*        presenter laptop
public/exam.*            exam on the phone
public/demo.*            browser demo, no server needed
talks/demo/              example talk in English, German and Turkish
```

`npm test` plays a whole talk through the room logic and checks the server’s safety rules.
`npm run demo` builds a static copy of the browser demo you can put on any web host.

## Credits

Built by [Selim Uçar](https://start.selimucar.de) for his own talks and lessons, and shared so you can use it for yours.
This is a hobby project: issues and pull requests are welcome, but there is no promised support.

Fonts under the SIL Open Font License (see `public/fonts`). QR codes by
[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).

## License

MIT. Use it, change it, run it at your school, your company, your community centre, your mosque, your church or your meetup. A mention is appreciated.
