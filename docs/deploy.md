# Publishing

Published at https://purgatory.omarniazi.workers.dev. There is one environment: a deploy goes straight to players.

The first version went out on 27 Dec 2026 under the name `fast-campus`, at https://fast-campus.omarniazi.workers.dev. The new address starts working with the first deploy after the rename. The old one keeps serving the old version until that Worker is deleted in the Cloudflare dashboard.

## Publish

1. `npm run play`, and walk around.
2. `npm run deploy`. It runs the type check and the tests first, and stops if either fails. If it says you are not signed in, run `npx cf auth login`.
3. Open the live site and join.

Everyone playing is disconnected for a moment and reconnects by themselves. Their tab keeps the old client until they reload, so the new server has to understand it.

**Undo:** in the Cloudflare dashboard, open the Worker `purgatory`, then Deployments, and roll back to an earlier version.

## What runs where

- Pages, scripts and styles are static files. They are free, unlimited, and do not start the Worker. Any address that matches no file does.
- `/ws` always starts the Worker, which passes the connection to the one Durable Object, `cs-lawn`.
- `public/_headers` sets caching and security headers. Files in `/assets/` have a hash in their name and are cached for a year.
- The Content-Security-Policy allows only the site's own files. A font, script or analytics service from elsewhere is blocked until it is added there.
- three.js is a separate file (`vite.config.ts`), so returning players download only the game's own code after a deploy.

## Limits of the free plan

| Limit | What it means here |
|---|---|
| 100,000 Durable Object requests a day, and the same for the Worker | 20 incoming messages count as one, so a player who never stops walking uses about 1,800 an hour. That is about 55 hours of walking a day for everyone together. |
| 13,000 GB-s of Durable Object time a day | One room awake all day uses about 10,800 |
| 0.5 GB of logs a day | Why `cloudflare.config.ts` turns invocation logs off: there would be one for every move |

The limits belong to the account, so other Workers use them too. When one runs out, multiplayer stops until 00:00 UTC (5 am in Pakistan). The page itself still loads.

## Logs

Errors are kept in the dashboard, under the Worker's Observability tab. Live: `npx cf observability tail --worker purgatory`.

## Known weak spots

- **No login or moderation.** Anyone with the link can join under any name and chat.
- **The room can be filled on purpose.** It takes 40 players and 60 connections, and there is no limit per person. Fixing it needs a login or a per-address limit.
- **No touch controls.** Phones can join but not walk.
- **One room.** Player 41 is refused. More rooms would mean choosing a Durable Object by name in `server/worker.ts`.
