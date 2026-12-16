/**
 * The studio look's pure parts (components/StudioChrome.tsx): the agent's state from what it last said, which clip the
 * Source monitor shows and where in its file, and the status bar's frame readout. Author: Lopes.
 */
import type { TimelineBlock } from './timeline-layout.ts';

export type AgentPhase = 'idle' | 'working' | 'done';
/** how long "ready" stays up after a turn, and how long a silent agent still counts as working */
export const DONE_SHOWN_MS = 8000;
export const WORK_SILENCE_MS = 20000;

/** The phase a run of activity leaves, at `now`: the last word heard (`last`), at `at`. Pure, for the test. */
export function agentPhaseAt(last: 'think' | 'act' | 'done' | null, at: number, now: number): AgentPhase {
  if (!last) return 'idle';
  if (last === 'done') return now - at < DONE_SHOWN_MS ? 'done' : 'idle';
  return now - at < WORK_SILENCE_MS ? 'working' : 'idle';
}

/** The video clip the Source monitor shows: the one picked, else the lowest video under the playhead. Pure. */
export function sourceBlock(blocks: readonly TimelineBlock[], picked: readonly TimelineBlock[], ms: number): TimelineBlock | null {
  const isVideo = (b: TimelineBlock) => b.kind === 'video' && Boolean(b.src);
  const own = picked.find(isVideo);
  if (own) return own;
  const under = blocks.filter((b) => isVideo(b) && !b.off && b.startMs <= ms && ms < b.endMs);
  return under.at(-1) ?? null;
}

/** Where in its file a block is at film time `ms` (seconds of the source). Pure. */
export function sourceSeconds(b: TimelineBlock, ms: number): number {
  const into = Math.min(Math.max(ms, b.startMs), b.endMs) - b.startMs;
  return ((b.inMs ?? 0) + into * (b.speed ?? 1)) / 1000;
}

/** The playhead's frame and the film's frame count, as `061/453`. Pure. */
export function frameReadout(ms: number, totalMs: number, fps: number): string {
  const total = Math.max(1, Math.round((totalMs / 1000) * fps));
  const at = Math.min(total, Math.floor((ms / 1000) * fps + 1e-6) + 1);
  const width = Math.max(3, String(total).length);
  return `${String(at).padStart(width, '0')}/${String(total).padStart(width, '0')}`;
}
