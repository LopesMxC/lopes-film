import { closeBrowsers } from '../../src/host.mjs';
import { recordProblem } from '../../src/problems.mjs';
import { closePageFrames } from './pageframes.mjs';

/**
 * Whether an error nothing caught leaves Studio able to keep serving: a browser's pipe that broke (every browser is
 * closed, the next drawing starts a new one) or a system call refused (a file or folder Windows, OneDrive or an
 * antivirus holds, a program that would not start). Anything else leaves its state unknown.
 * @param {any} e
 */
export function survivable(e) {
  if (/playwright-core/.test(String(e?.stack ?? ''))) return 'browser';
  return typeof e?.syscall === 'string' && typeof e?.code === 'string' ? 'system' : null;
}

/**
 * Studio's last line: an error nothing caught is written down and, when survivable, ends only the chore it came from.
 * Before, a folder held by Windows ended Studio a minute after each start and the app started it again without end.
 * @param {(line: string) => void} [log]
 */
export function keepStudioAlive(log = (line) => console.error(line)) {
  process.on('uncaughtException', (e) => {
    log(`uncaught: ${e?.stack ?? e}`);
    recordProblem({ area: 'studio', step: 'uncaught', what: String(e?.message ?? e) });
    const kind = survivable(e);
    if (kind === 'browser') { void closePageFrames().catch(() => {}); void closeBrowsers(); }
    if (!kind) process.exit(1);
  });
  process.on('unhandledRejection', (e) => {
    log(`unhandled rejection: ${/** @type {any} */ (e)?.stack ?? e}`);
    recordProblem({ area: 'studio', step: 'unhandled rejection', what: String(/** @type {any} */ (e)?.message ?? e) });
  });
}
