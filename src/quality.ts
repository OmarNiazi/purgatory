/** Steps the picture quality down by itself on slower computers. */

export interface Level { ratio: number; grass: number; shadow: number; city: number }
/** Best first: screen pixels per point, share of the grass, shadow map size, and share of the city drawn. */
const LEVELS: Level[] = [
  { ratio: 1.75, grass: 1, shadow: 2048, city: 1 }, { ratio: 1.25, grass: 0.7, shadow: 2048, city: 0.75 },
  { ratio: 1, grass: 0.4, shadow: 1024, city: 0.5 }, { ratio: 0.75, grass: 0.2, shadow: 1024, city: 0.3 },
];

export function watchQuality(apply: (level: Level) => void) {
  /** Each level gets one second chance, so a short slow spell does not cost the good look for good. */
  const retried = LEVELS.map(() => false);
  let level = 0, fps = 60, slowFor = 0, fastFor = 0, settle = 4;
  const change = (to: number) => {
    level = to;
    settle = 1;
    apply(LEVELS[to]!);
  };
  apply(LEVELS[0]!);
  return {
    report: () => `${fps.toFixed(0)} fps · quality ${LEVELS.length - level}/${LEVELS.length}`,
    /** Call once a frame with the seconds since the last one. */
    frame(dt: number): void {
      // A long gap means the tab was in the background or still loading, which says nothing about the computer.
      if (dt > 0.2) settle = 2;
      if (settle > 0) {
        settle -= dt;
        fps = 60;
        slowFor = fastFor = 0;
        return;
      }
      fps += (1 / Math.max(dt, 0.001) - fps) * 0.04;
      slowFor = fps < 38 ? slowFor + dt : 0;
      fastFor = fps > 55 ? fastFor + dt : 0;
      if (slowFor > 3 && level < LEVELS.length - 1) change(level + 1);
      else if (fastFor > 12 && level > 0 && !retried[level - 1]) {
        retried[level - 1] = true;
        change(level - 1);
      }
    },
  };
}
