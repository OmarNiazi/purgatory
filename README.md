# Purgatory

I'm rebuilding the FAST-NUCES Islamabad campus as a multiplayer 3D game that runs in the browser. You type a name, pick a shirt and walk out onto the CS Lawn with whoever else is online. You can run, jump and chat.

Play it at https://purgatory.omarniazi.workers.dev.

So far it has the lawn, the gardens, the courts and the outsides of Blocks A to D, with the ramp and stairs that connect the three levels. Past the walls you can see the Margalla ridge, Faisal Mosque, Centaurus and the Rawalpindi skyline, each in its real direction. You can't go inside any building yet. The plan is to open the library first and fill it with past papers.

There are no 3D models or image files in here. Every building, tree and texture is drawn in code when the page loads, so the whole game is about a 230 KB download.

## Controls

| Key | What it does |
|---|---|
| W A S D or arrows | Walk |
| Shift | Run |
| Space | Jump |
| Mouse | Look around (click first), scroll to zoom |
| Enter | Chat |
| F3 | Frame rate and position |

You need a keyboard. Phones can open it and join, but they can't walk yet.

## How to run it

You need Node 22.18 or newer.

```Shell
npm install
npm run play
```

Then open http://localhost:4173. To join from another computer on the same Wi-Fi, use the "Network" address it prints.

If nobody is around, this sends in 20 bots that wander about and chat:

```Shell
npm run bots -- 20 http://localhost:4173
```

To work on the code, use `npm run dev` instead. It runs on http://localhost:5173 and reloads when you save. `npm test` and `npm run typecheck` take about a second each.

## What's in here

- `src/`: the game, in TypeScript and Three.js
- `shared/`: the campus layout, collisions and the messages players send. To move a tree or a bench, edit `shared/placement.ts`.
- `server/`: the multiplayer room, which runs on a Cloudflare Worker
- `scripts/` and `tests/`: the bots and the tests

There's more in the docs:

- [How it works](docs/architecture.md)
- [The campus, the levels and the city around it](docs/world.md)
- [Publishing it, and what the free plan allows](docs/deploy.md)
- [Why it's built this way](docs/decisions.md)

## Notes

Parts of the campus are guesses. The lawn, the gardens and Blocks A, B and C follow their outlines on OpenStreetMap. Block D and the courts are estimated from satellite views, heights are by eye, and the backs of the buildings are mostly made up. If you study here, you'll spot things that are off.

There's no login or moderation. Anyone with the link can join under any name, and the lawn holds 40 people at a time.

## Credits

- Building, road and lawn outlines: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- The shape of the hills: NASA SRTM height data, through [Open Topo Data](https://www.opentopodata.org/).
- The buildings are modelled by eye from satellite views, a [2022 campus tour video](https://www.youtube.com/watch?v=DuxVX27-YRQ), the [university's own photos](https://isb.nu.edu.pk/assets/img/education/campus-8.webp) and public Instagram posts by [@fast.clicks](https://www.instagram.com/fast.clicks/) and [@__fasthetic](https://www.instagram.com/__fasthetic/). None of their pictures are used in the game.
