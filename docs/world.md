# The world

## Coordinates

Metres. The origin is the lawn corner next to Block C and the garden. +x runs along the front of Block C towards Block D (compass bearing 58.6°). -z runs from Block C across the lawn to the gates (328.6°). +y is up, and 0 is the lawn. Rawalpindi lies behind Blocks C and D, towards +z.

Angles called `turn` go from +z towards +x.

## Levels

Half a floor is taken as 1.9 m (`HALF_FLOOR` in `shared/world.ts`).

| Height | What is there |
|---|---|
| `LIBRARY`, +1.9 | Block C's ground floor |
| 0 | The lawn, the garden, the front of Block B |
| `LOW`, -1.9 | The tables in front of Block C, its basement, the front of Block D |

`groundAt(x, z)` gives the ground's height anywhere. Steps, bridges, walls and railings are not ground: they are boxes in `shared/solids.ts`.

`src/blocks.ts` measures heights from the basement floor, so add `LOW` to compare them with the rest.

## Between Blocks B and C

The lane runs from the garden under the bridge, level with the lawn. Block B's side door and the library doors face each other across it, under two bridge decks that join the first and second floors. In front of the bridge the ground beside Block C is as low as the plaza.

Block C is open on this side. Left of the library doors, seen from Block B, a square staircase climbs from the basement to the sixth floor, with its landings towards Block B and the lift beside it. `FLOORS` in `shared/stairs.ts` holds the floor heights. People can walk on all of it. The lift doors are scenery.

## Changing the campus

| To | Edit |
|---|---|
| Move or add a tree, bench, lamp, table or hedge | `shared/placement.ts`. What you see and what you bump into both follow. |
| Change an area, level or slope | `shared/world.ts`, then check `groundAt` and the walking tests |
| Move the staircase, the lift or the library doors | `shared/stairs.ts`. The drawing in `src/bridge.ts` and the collisions follow. |
| Change how a building looks | `src/blocks.ts` or `src/older.ts`. Its collision box is separate, in `shared/solids.ts`. |
| Change a colour or surface | `src/materials.ts` |
| Add a new kind of object | A function in `src/props.ts`, positions in `shared/placement.ts`, and a box or post in `shared/solids.ts` |

`Builder.box(material, x0, x1, y0, y1, z0, z1)` takes the ends of x and z in either order. `Builder.base` lifts everything placed after it, for things on other levels.

## Outside the walls

Everything stands in its true direction and at its true size, seen from the campus.

- **Add or move a landmark:** the `LANDMARKS` list in `src/horizon-data.ts`, by latitude and longitude. `glass`, `tower` and `flats` are plain boxes. The other kinds are drawn in `src/city.ts`.
- **Windows** are worked out in the building shader in `src/city.ts`, which compares the numbers in `LOOK` directly. Change both together.
- **How much is drawn** on slower computers: `city` in `LEVELS` in `src/quality.ts`. The smallest things go first.

`src/horizon-tables.ts` holds the packed data, two characters or one per number. The scripts that produced it from OpenStreetMap and SRTM were not kept, so the terrain, land use and houses cannot be regenerated, only edited by hand or fetched again.

## What is not measured

- Placed by eye, because OpenStreetMap does not have them: the buildings right next to the campus, the flats in G-11/4, the tower block with a crane, the water tank by the highway and the radio mast by the Islamic University.
- Streets without mapped houses are filled in with typical ones.
- Faisal Mosque's minarets are drawn 8 m thick, so that they can be seen from 8 km away.
- Still to check on campus: the 1.9 m half floor, the level in front of Block D, how deep Block C's stair hall is, Block B's side door, and the backs of all the blocks.
