# Decisions

Choices the code cannot explain by itself. Newest first. Add one when you make a choice someone might undo by mistake: what, why, and when to think again.

**Railings do not stop the camera** (28 Dec 2026). A collision box marked `open` blocks people but not the camera. The guards round Block C's stairwell run its full height, and the camera would otherwise be pushed into the player's back on every flight.

**Block C's tower is level with its porch towards Block B, and set back at the other end** (28 Dec 2026). The photos of the garden side show one flat wall from the ground to the roof, and the staircase needs it to go straight up. It only looks lopsided from the lawn.

**Code is checked against itself, not against pictures** (28 Dec 2026). Tests cover walking, the layout, compass directions, the room's rules and the connection. Looks are checked by eye with `window.look`. Think again if visual mistakes start reaching players.

**The server gets the ground, not the furniture** (28 Dec 2026). `shared/world.ts` was split so that the Worker no longer plants trees and builds collision boxes each time it wakes. Its bundle went from 19.6 KB to 8.8 KB. Think again if the server has to check walls.

**Worker types are generated, not installed** (28 Dec 2026). `npm install` runs `cf workers types`, which writes types that match the compatibility date and know the Durable Object by name. After changing `cloudflare.config.ts`, run `npm run prepare`.

**Lost connections are counted in pings, not seconds** (28 Dec 2026). Browsers slow timers to once a minute in background tabs. A 40-second limit made every idle background tab reconnect each minute, with "left" and "joined" in everyone's chat.

**Real surroundings, simplified with distance** (28 Dec 2026). The view had to be recognisably Islamabad in every direction, so directions, sizes and the ridge are real, and details are not.

**Everything is drawn in code** (27 Dec 2026). No models or textures to download, license or keep in step, and the whole game is under 250 KB compressed. The price is that shapes are numbers in source files.

**One mesh per material** (27 Dec 2026). The campus is thousands of boxes. Merged by material it costs about 40 draw calls. The price is that single objects cannot be moved after start-up.

**The room knows nothing about Cloudflare** (27 Dec 2026). `server/room.ts` takes its sending, saving and timing from outside, so the rules are tested in plain Node and could be hosted elsewhere.

**Cloudflare's free plan, one Durable Object** (27 Dec 2026). It costs nothing while nobody plays, because the room sleeps. Think again when 40 players at once or 55 hours of walking a day is not enough.
