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

type Box = { left: number; top: number; width: number; height: number };
/**
 * The part of `r` seen inside `box` (a scrolled panel: the timeline's rows): `r` itself when inside, the seen part when
 * partly, and when it is scrolled out of sight (a track below the timeline's bottom) a small box just inside the edge
 * nearest it, so a cursor goes to where the panel would scroll to, never under the window's other panels.
 */
export function clipTo(r: Box, box: Box, inset = 8): Box {
  const left = Math.max(r.left, box.left), top = Math.max(r.top, box.top);
  const right = Math.min(r.left + r.width, box.left + box.width), bottom = Math.min(r.top + r.height, box.top + box.height);
  if (right - left >= 4 && bottom - top >= 4) return { left, top, width: right - left, height: bottom - top };
  const x = Math.min(box.left + box.width - inset, Math.max(box.left + inset, r.left + r.width / 2));
  const y = Math.min(box.top + box.height - inset, Math.max(box.top + inset, r.top + r.height / 2));
  return { left: x - 2, top: y - 2, width: 4, height: 4 };
}

/** `r` (measured off `el`) as seen through every panel around `el` that scrolls or clips its content. */
export function seenRect(el: Element, r: Box): Box {
  let out = r;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
    const b = p.getBoundingClientRect();
    if (b.width < 8 || b.height < 8) continue;
    out = clipTo(out, { left: b.left, top: b.top, width: b.width, height: b.height });
  }
  return out;
}
