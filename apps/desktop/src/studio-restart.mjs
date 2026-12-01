/**
 * How long the app waits before starting its Studio again after it stopped. A Studio that stops again and again at
 * once (a port taken, a project it cannot open) was started again every second, without end: each start loading
 * every tab again. Now the wait doubles each time it stops soon after starting, up to RESTART_MAX_MS; one that ran a
 * while (SETTLED_MS) starts again at once, as before. Reads no Electron module, so `node --test` can use it.
 */
export const RESTART_MS = 1000;
export const RESTART_MAX_MS = 60_000;
export const SETTLED_MS = 60_000;

/** stops this close together count as one run of stops (a Studio falling over a minute after each start) */
export const STOPS_WINDOW_MS = 15 * 60_000;
export const STOPS_BEFORE_WAITING = 3;

/**
 * The wait before the next start: `last`, the wait before this Studio started (0: none); `ran`, how long it ran (ms);
 * `stopsLately`, how many times it stopped within STOPS_WINDOW_MS, this one included. A Studio that ran a minute and
 * then fell over the same way each time was started again every second without end; from the third stop in a row the
 * wait grows as for one that stops at once.
 */
export function restartDelay(last, ran, stopsLately = 1) {
  if (stopsLately >= STOPS_BEFORE_WAITING) return Math.min(RESTART_MAX_MS, Math.max(RESTART_MS * 5, (last || RESTART_MS) * 2));
  if (ran >= SETTLED_MS || !last) return RESTART_MS;
  return Math.min(RESTART_MAX_MS, last * 2);
}

/** The stop times still inside the window, with `now` added. @param {number[]} stops @param {number} now */
export function noteStop(stops, now) {
  return [...stops.filter((t) => now - t < STOPS_WINDOW_MS), now];
}
