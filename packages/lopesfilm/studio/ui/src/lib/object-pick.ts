/**
 * One thing picked in a busy picture for its cutout (SlimSAM, src/local-cutout.mjs): a drag is a box round it, a click a
 * point on it (Alt-click: a point off it). What `cutout` / `cutout-video` take as --box and --point, all 0..1.
 */
export type Pick = { box: { x0: number; y0: number; x1: number; y1: number } | null; points: Array<{ x: number; y: number; on: boolean }> };

export const EMPTY_PICK: Pick = { box: null, points: [] };

/** A press that moved less than this (of the picture) is a click, not a box. */
export const CLICK = 0.012;

const n = (v: number) => String(Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000);

/** The pick after a press at `a` let go at `b`: a box, or one more point. */
export function pickAfter(pick: Pick, a: { x: number; y: number }, b: { x: number; y: number }, off: boolean): Pick {
  if (Math.abs(b.x - a.x) < CLICK && Math.abs(b.y - a.y) < CLICK) return { ...pick, points: [...pick.points, { x: b.x, y: b.y, on: !off }] };
  return { ...pick, box: { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) } };
}

/** The run's options, or null while the pick says nothing yet (a video needs its box: it is what is followed). */
export function pickArgs(pick: Pick, video = false): { box?: string; point?: string } | null {
  const box = pick.box ? [pick.box.x0, pick.box.y0, pick.box.x1, pick.box.y1].map(n).join(',') : undefined;
  if (video) return box ? { box } : null;
  const point = pick.points.some((p) => p.on) ? pick.points.map((p) => `${p.on ? '' : '!'}${n(p.x)},${n(p.y)}`).join(';') : undefined;
  if (!box && !point) return null;
  return { ...(box ? { box } : {}), ...(point ? { point } : {}) };
}
