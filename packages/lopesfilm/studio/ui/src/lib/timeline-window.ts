/**
 * The timeline in a window of its own (a second monitor): the same project opened with `?pane=timeline`, showing the
 * timeline alone. The editor's window keeps the sound and the picture; the two talk over a BroadcastChannel (same
 * origin, same session): the editor tells the playhead and the selection, the timeline window asks to seek or play.
 * Edits go to Studio as always, and both windows hear the film change through the project's events.
 */

import type { FilmInfo } from '@/editor/Preview';

export type TimelineMessage =
  | { type: 'alive' }
  | { type: 'bye' }
  | { type: 'close' }
  | { type: 'time'; ms: number; playing: boolean }
  | { type: 'seek'; ms: number }
  | { type: 'toggle' }
  | { type: 'pause' }
  | { type: 'playRange'; startMs: number; endMs: number }
  | { type: 'select'; keys: readonly string[] }
  /* whether the agent works in this project now (the timeline window has no app behind it to ask) */
  | { type: 'working'; on: boolean }
  /* what the agent is doing while not editing (the chat's lopesfilm:agent-activity), for the cursors there */
  | { type: 'activity'; detail: { phase: 'think' | 'act' | 'done'; act?: string; detail?: string } }
  /* where the preview placed each clip, and the film's length (the timeline window draws no preview of its own) */
  | { type: 'info'; info: FilmInfo };

/** This page is the timeline's own window. */
export const TIMELINE_WINDOW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('pane') === 'timeline';

/** The window says it is alive this often; the editor takes it for gone after ALIVE_GONE_MS without a word. */
export const ALIVE_MS = 1000;
export const ALIVE_GONE_MS = 3500;

/** The link between the editor and its timeline window, for one project. */
export function timelineLink(projectId: string, on: (message: TimelineMessage) => void) {
  if (typeof BroadcastChannel === 'undefined') return { post: () => {}, close: () => {} };
  const channel = new BroadcastChannel(`lopesfilm.timeline.${projectId}`);
  channel.onmessage = (e) => on(e.data as TimelineMessage);
  return { post: (message: TimelineMessage) => channel.postMessage(message), close: () => channel.close() };
}

/** The address of the timeline window: this page's own, with `pane=timeline`. */
export function timelineWindowUrl(href = location.href): string {
  const url = new URL(href);
  url.searchParams.set('pane', 'timeline');
  return url.toString();
}

/** Whether two selections are the same keys in the same order (a selection told back is not told again). */
export function sameKeys(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((k, i) => k === b[i]);
}
