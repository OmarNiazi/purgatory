# CS Lawn

A walkable, multiplayer 3D version of the CS Lawn at FAST-NUCES Islamabad. Runs in a browser.

## Play

```
npm install
npm run play
```

Open http://localhost:4173 on this computer. On another computer on the same Wi-Fi, open the "Network" link that the command prints.

W A S D to walk, Shift to run, Space to jump, click to look around, Enter to chat, F3 for speed numbers.

## Online

Live at https://fast-campus.omarniazi.workers.dev on Cloudflare's free plan.

- `npm run deploy` builds and publishes the current code. If it says you are not signed in, run `npx cf auth login` first.
- The free plan allows 100,000 requests a day, shared by every Worker in the account. A walking player uses about 1,800 an hour. When it runs out, multiplayer stops until 00:00 UTC (5 am in Pakistan).
- Anyone with the link can join and chat. There is no login or moderation yet.

## Work on it

- `npm run dev` starts it on http://localhost:5173 and reloads when you save. This one only answers on this computer.
- `npm test` and `npm run typecheck` check it.
- `npm run bots -- 20 http://localhost:4173` sends in 20 test players.

## Where things are

- `shared/world.ts`: the layout in metres. Move a tree, bench or building here.
- `src/blocks.ts`: Blocks C and D. `src/older.ts`: Blocks A and B. `src/levels.ts`: the ramp, stairs, railings, grass bank and pergola. `src/campus.ts`: materials, the ground and the courts. `src/props.ts`: benches, tables, gazebos, lamps and plants.
- `src/horizon.ts`: everything outside the walls, put together from `src/land.ts` (the plain, the Margalla Hills, the haze) and `src/city.ts` (buildings, trees, pylons, landmarks). `src/horizon-data.ts` holds the positions. Add or move a landmark in its `LANDMARKS` list, by latitude and longitude.
- `shared/collide.ts`: walking, stairs, slopes and walls.
- `server/room.ts`: the multiplayer rules. `server/worker.ts` runs them on Cloudflare.

## Levels

Set at the top of `shared/world.ts`. Each step is half a floor, taken as 1.9 m (`HALF_FLOOR`).

- `LIBRARY`, +1.9 m: Block C's ground floor.
- 0 m: the CS Lawn, the garden and the front of Block B.
- `LOW`, -1.9 m: the tables in front of Block C, its basement and the front of Block D.

`groundAt(x, z)` gives the ground height anywhere. Steps, bridges, walls and railings are boxes in `SOLIDS`.

## Outside the walls

Everything stands in its true direction and at its true size, seen from the campus. +x is bearing 58.6°, along the front of Block C. The gates face 328.6°, and Rawalpindi lies behind Blocks C and D.

- Slower computers draw fewer buildings and trees. `city` in `LEVELS` in `src/main.ts` sets how many.
- Placed by eye, because OpenStreetMap does not have them: the buildings right next to the campus, the flats in G-11/4, the tower block with a crane, the water tank by the highway and the radio mast by the Islamic University.
- Streets without mapped houses are filled in with typical ones. Faisal Mosque's minarets are drawn 8 m thick so they can be seen from 8 km away.

## Credits

Building, road and lawn outlines, inside and outside the campus: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The shape of the hills: NASA SRTM height data, through [Open Topo Data](https://www.opentopodata.org/). The buildings were modelled by eye from a [2022 campus tour video](https://www.youtube.com/watch?v=DuxVX27-YRQ), public Instagram posts by [@fast.clicks](https://www.instagram.com/fast.clicks/) and [@__fasthetic](https://www.instagram.com/__fasthetic/), the [university's own photos](https://isb.nu.edu.pk/assets/img/education/campus-8.webp) and satellite views; no picture from them is used in the game. Everything is drawn in code.
