# Architecture

## The parts

```
browser                                     Cloudflare
main.ts ── hud.ts        page and forms     worker.ts   HTTP, WebSocket, sleep and wake
   │  ├─── player.ts     you                    │
   │  ├─── remote.ts     everyone else      room.ts     the rules, no Cloudflare in it
   │  └─── net.ts ═════════ WebSocket ═════════╝
   └────── campus, trees, grass, crowd, horizon, sky
```

Both sides share `shared/protocol.ts` (messages and limits) and `shared/world.ts` (the ground).

| Files | Job |
|---|---|
| `shared/world.ts` | Levels, areas, buildings, `groundAt(x, z)` |
| `shared/placement.ts` | What stands where: trees, benches, lamps, hedges |
| `shared/solids.ts` | Collision boxes and posts, worked out from the layout, the stairs and what stands on the ground |
| `shared/stairs.ts` | Flights of steps, and the floors of Block C's open stair hall |
| `shared/collide.ts` | Walking, steps, slopes, walls, the camera ray |
| `src/builder.ts`, `src/materials.ts` | Collect shapes and merge them into one mesh per material |
| `src/stairs.ts` | Draws a flight of steps or a steel railing |
| `src/campus.ts` | Puts the campus together from `src/blocks.ts` (C and D), `src/older.ts` (A and B), `src/bridge.ts` (between B and C), `src/levels.ts` and `src/props.ts` |
| `src/horizon.ts` | Puts the surroundings together from `src/land.ts` and `src/city.ts` |
| `src/quality.ts` | Lowers the picture quality on slow computers |

## Start-up

Everything is built once, in the browser, before the Join button is enabled. No models or images are downloaded. If anything throws before that, `src/hud.ts` says the browser could not draw the lawn.

## Every frame

1. Other players move along their recorded track, 190 ms in the past, which hides gaps between updates.
2. You move in fixed steps of 1/60 s against `SOLIDS`, so walking feels the same at any frame rate.
3. The grass patch, the shadow area and the sky follow the camera.
4. `Crowd` poses one skeleton per person and writes it into shared instanced meshes, so 40 people cost the same draw calls as one.
5. Shadows are redrawn every second frame. They cost about as much as the picture.
6. `src/quality.ts` watches the frame rate: 3 s below 38 fps goes down a level, 12 s above 55 fps tries the better level again, once.

Draw order (`renderOrder`) puts what hides the most first, so covered pixels cost nothing: 1 walls, 2 campus ground, 3 city buildings, 3.1 trees outside, 3.3 land, 4 sky, 5 thin lines.

## Messages

JSON, typed in `shared/protocol.ts`. The only exception is the text `ping`, which Cloudflare answers with `pong` without waking the room.

| From the client | The server does |
|---|---|
| `join` | Cleans the name, gives an id and a spawn point, answers `welcome` or `refused`, tells the others |
| `move` | Clamps the position to the campus and above the ground, then sends all moves of a 50 ms window together as `moves` |
| `chat` | Cleans the text, allows 5 per 6 s, sends it to everyone |

A client reports its position 10 times a second, and only when it changed. More than 300 messages in 10 s cuts the connection.

The server trusts positions inside the campus: it does not check walls or speed. That is fine for a social space and would not be for a competitive one.

## Connection life

- **Sleep.** The Durable Object sleeps while nobody sends anything. Each player's details are saved on their connection, and the constructor restores them on waking. Chat and flood counters start again, which is harmless.
- **Lost link.** `src/net.ts` pings every 15 s and gives up after two unanswered pings. It counts pings, not seconds, because browsers slow the timer to once a minute in background tabs.
- **Reconnect.** Waits 0.5 s, doubling up to 8 s. The player gets a new id and carries on from the same spot.
- **Refused.** The join form comes back with the reason, also in the middle of a game.
