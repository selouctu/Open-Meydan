# Open Meydan

**Make the room talk back.**

Open Meydan is a free, self-hosted tool for live talks. People scan a QR code, build a small character on their phone,
and that character walks onto your stage. From then on the audience is part of the show: when they vote, their
characters walk under their answer. The bar chart is made of people.

[**Try the demo in your browser**](https://start.selimucar.de/open-meydan/demo/) (no install, simulated audience, in English, German or Turkish)

![Poll in the night world](docs/img/poll-night.jpg)

> A *meydan* is the open square in the middle of town. You find one in Istanbul, Tehran, Cairo and Sarajevo.
> It is where people meet, argue, trade and celebrate. This tool turns your audience into one.

## What you get

**Ten interactions**

| | |
|---|---|
| **Poll** | People walk under the option they chose |
| **Quiz** | Right answers cheer, the reveal explains, points go to the leaderboard |
| **Scale** | Everyone stands above a number from 0 to 10, the reveal drops the average |
| **Applause meter** | Everyone taps, the meter shows how loud the room is |
| **Tug of war** | Pick a side, then tap to pull the rope |
| **Word cloud** | Up to three words each, the common ones grow |
| **Questions** | Sent from phones, voted up by the room, pinned by you |
| **Spotlight** | Draws one person from the room, with a drumroll |
| **Timer** | Big countdown for group work |
| **Leaderboard** | Podium for the quiz winners |

**Six worlds**, switchable live from the remote

| Night | Meydan | Game Boy |
|---|---|---|
| ![Night](docs/img/poll-night.jpg) | ![Meydan](docs/img/tug-meydan.jpg) | ![Game Boy](docs/img/scale-gameboy.jpg) |
| **Classic** | **Red Dot** | **Business** |
| ![Classic](docs/img/quiz-classic.jpg) | ![Red Dot](docs/img/poll-reddot.jpg) | ![Business](docs/img/quiz-business.jpg) |

The crowd is always the same pixel characters. The world around them changes: a starry night, the square at dusk,
four shades of green, white slides like a classic deck, a black stage with one red circle, and calm navy for boardrooms.
Everything people have to read is set in a plain, clear font.

**A remote on your phone** with your speaker notes, next and back, live results, the spotlight draw and pinning questions.

**No accounts, no tracking, no database.** People join with a first name only. Everything lives in memory and is gone
when the server stops. A word filter keeps names, words and questions clean.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer. There are no dependencies to install.

```bash
git clone https://github.com/selouctu/Open-Meydan.git
cd Open-Meydan
MEYDAN_KEY=choose-a-secret node server.js
```

Then open three things:

| Screen | Address | Who |
|---|---|---|
| Stage | `http://localhost:3000/stage` | Projector or big screen |
| Remote | `http://localhost:3000/remote#k=choose-a-secret` | Your phone |
| Audience | `http://localhost:3000/` | Everyone else (shown as QR code on the stage) |

For a real talk, run it on a server the audience can reach, for example behind a reverse proxy with HTTPS.
With Docker:

```bash
docker compose up -d
```

### Settings

| Variable | Meaning | Default |
|---|---|---|
| `MEYDAN_KEY` | Password for the remote. Without it, a random one is printed at start | random |
| `TALK` | Folder with your `talk.json` | `talks/demo` |
| `PORT` | Port | `3000` |
| `MAX_PEOPLE` | How many people can join | `500` |

If you put it behind nginx, turn off response buffering for `/api/events` so live updates arrive instantly.

## Write your talk

A talk is one JSON file. Copy `talks/demo`, change the slides, start the server with `TALK=talks/my-talk`.

```json
{
  "title": "Make the room talk back",
  "speaker": "Your name",
  "lang": "en",
  "theme": "classic",
  "slides": [
    { "type": "title", "title": "Make the room talk back" },
    { "type": "poll", "question": "Where are you from?", "options": ["North", "South", "East", "West"] },
    { "type": "applause", "title": "Give it up for our hosts", "seconds": 10 },
    { "type": "end", "title": "Thank you", "link": "https://example.com" }
  ]
}
```

All slide types and fields: [docs/TALK_FORMAT.md](docs/TALK_FORMAT.md). The interface speaks English, German and Turkish (`"lang": "en"`, `"de"` or `"tr"`). The demo talk comes in all three languages.

## Keyboard on the stage

| Key | Action |
|---|---|
| Right, Space, Page Down | Next (needs `#k=your-key` in the stage address) |
| Left, Page Up | Back |
| B | Black screen |
| T | Next world |
| D | Spotlight draw |
| S | Sound on this screen |
| F | Fullscreen |

Most presenter clickers send Page Down and Page Up, so they work too.

## How it works

One small Node server, no framework, no build step. The room logic is a single state machine in
`public/shared/core.js`. The server runs it for live talks, and the demo runs the very same file in the browser with
a simulated audience. Phones and stage get updates over Server-Sent Events. Sounds are synthesised with the Web Audio API,
there are no audio files.

```
server.js              HTTP + live updates
public/shared/core.js  the room: steps, answers, scores
public/stage.*         big screen
public/phone.*         audience
public/remote.*        presenter
public/demo.*          browser demo with simulated audience
talks/demo/talk.json   example talk
```

Check the room logic with `npm test`. Build a static copy of the demo with `npm run demo`.

## Credits

Built by [Selim Uçar](https://start.selimucar.de) for his own talks, and shared so you can use it for yours.
This is a hobby project: issues and pull requests are welcome, but there is no promised support.

Fonts under the SIL Open Font License (see `public/fonts`). QR codes by
[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).

## License

MIT. Use it, change it, run it at your school, your company, your community centre or your meetup. A mention is appreciated.
