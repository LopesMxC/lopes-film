/** The agents' cursors on screen (components/AgentCursor): where each may aim. */

/** How close two cursors may be before one steps aside, and how far from the window's edges they stay. */
const APART_PX = 44;
const EDGE_PX = 28;
/**
 * Where cursor `i` aims, made fit to be seen: off the window's edges and corners (a place measured off something not
 * drawn, or scrolled away, is brought in; one at 0,0 or not a number is the middle), and never on top of another
 * cursor (each steps aside from the others, the lower lane to the left).
 */
export function keepApart(i: number, gx: number, gy: number, sims: ReadonlyArray<{ x: number; y: number; seeded: boolean } | undefined>, shown: ReadonlyArray<unknown>, w = globalThis.innerWidth ?? 1280, h = globalThis.innerHeight ?? 720): [number, number] {
  if (!Number.isFinite(gx) || !Number.isFinite(gy) || (gx < 2 && gy < 2)) { gx = w / 2; gy = h / 2; }
  for (let j = 0; j < sims.length; j++) {
    const o = sims[j];
    if (j === i || !o?.seeded || !shown[j]) continue;
    const dx = gx - o.x, dy = gy - o.y, d = Math.hypot(dx, dy);
    if (d >= APART_PX) continue;
    const ux = d > 0.5 ? dx / d : i < j ? -1 : 1, uy = d > 0.5 ? dy / d : 0.35;
    gx += ux * (APART_PX - d); gy += uy * (APART_PX - d);
  }
  return [Math.min(w - EDGE_PX, Math.max(EDGE_PX, gx)), Math.min(h - EDGE_PX, Math.max(EDGE_PX, gy))];
}
