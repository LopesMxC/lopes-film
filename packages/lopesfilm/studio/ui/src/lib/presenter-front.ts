/**
 * Captions (and any text) behind the presenter: the presenter's clip, with its background taken out (cutout-video), put
 * back over the words, on a track of its own just above the topmost caption track over the presenter (SPEC §1
 * Captions: a caption track is drawn over the tracks below it, under the ones above). The copy keeps everything that
 * places the original (its `at`, `#t=`, speed, box, style, motion), so the two line up frame for frame; its sound is
 * off, the original's plays. Its edge is then refined with the inspector's Mask, like any clip's. Author: Lopes.
 */
import type { Film, Op } from '../api.ts';

/** The edit, or null when the clip is not in the film. `cutout`: the file the background was taken out of (no `#t=`). */
export function presenterFrontOps(film: Film, clipId: string, cutout: string): Op[] | null {
  const p = film.tracks.findIndex((tr) => tr.clips.some((c) => c.id === clipId));
  if (p < 0) return null;
  const clip = film.tracks[p]!.clips.find((c) => c.id === clipId)!;
  const frag = clip.src.includes('#') ? `#${clip.src.split('#', 2)[1]}` : '';
  const { id: _id, ...rest } = clip;
  /* over the captions that show over the presenter (the topmost of them); with none, on top of everything */
  const captions = film.tracks.findIndex((tr, i) => i < p && Boolean(tr.captions));
  const at = captions >= 0 ? captions : 0;
  return [{ op: 'insert', clip: { ...rest, src: `${cutout}${frag}`, volume: 0 }, track: { insert: at } }];
}
