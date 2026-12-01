/**
 * The system's permissions the app needs, asked the system's way: the microphone and the camera (Studio's record
 * buttons), and for the activity monitor (activity-monitor.mjs) Accessibility, which lets it read the window titles.
 *
 * On a Mac a page's getUserMedia alone is not enough: once the person said no (or an update made the app look like
 * another one to the system), the page only gets "denied" and never a question. So the app asks first with
 * systemPreferences.askForMediaAccess, and when the system says no it can open the right pane of System Settings.
 *
 *   status(kind)  → 'granted' | 'denied' | 'restricted' | 'not-determined' | 'unknown'
 *   request(kind) → the status after asking (the system asks the person only when it was not determined)
 *   openSettings(kind) → the pane where the person turns it on
 *
 * kind: 'microphone' | 'camera' | 'accessibility'
 */
import { shell, systemPreferences } from 'electron';

export const KINDS = /** @type {const} */ (['microphone', 'camera', 'accessibility']);

/** @param {unknown} kind @returns {kind is 'microphone' | 'camera' | 'accessibility'} */
export const isKind = (kind) => KINDS.includes(/** @type {any} */ (kind));

/** The System Settings pane (Mac) or Settings page (Windows) of each kind. */
export const SETTINGS_PANE = {
  darwin: {
    microphone: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone',
    camera: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Camera',
    accessibility: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility',
    automation: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Automation',
  },
  win32: {
    microphone: 'ms-settings:privacy-microphone',
    camera: 'ms-settings:privacy-webcam',
  },
};

/** @param {'microphone' | 'camera' | 'accessibility'} kind @param {string} [platform] */
export function status(kind, platform = process.platform) {
  try {
    if (kind === 'accessibility') {
      if (platform !== 'darwin') return 'granted';
      return systemPreferences.isTrustedAccessibilityClient(false) ? 'granted' : 'not-determined';
    }
    if (platform === 'darwin' || platform === 'win32') return systemPreferences.getMediaAccessStatus(kind);
    return 'granted';
  } catch { return 'unknown'; }
}

/** @param {'microphone' | 'camera' | 'accessibility'} kind @param {string} [platform] */
export async function request(kind, platform = process.platform) {
  if (platform !== 'darwin') return status(kind, platform);
  if (kind === 'accessibility') {
    /* true: the system shows its own dialog, which takes the person to the list (no answer comes back to the app) */
    try { return systemPreferences.isTrustedAccessibilityClient(true) ? 'granted' : 'not-determined'; } catch { return 'unknown'; }
  }
  const now = status(kind, platform);
  if (now !== 'not-determined') return now;
  try { return (await systemPreferences.askForMediaAccess(kind)) ? 'granted' : 'denied'; } catch { return status(kind, platform); }
}

/** @param {string} kind @param {string} [platform] @returns {Promise<boolean>} whether a pane was opened */
export async function openSettings(kind, platform = process.platform) {
  const pane = /** @type {Record<string, Record<string, string>>} */ (SETTINGS_PANE)[platform]?.[kind];
  if (!pane) return false;
  try { await shell.openExternal(pane); return true; } catch { return false; }
}

/**
 * What a page's request for the microphone or the camera gets: on a Mac the system asked first (each device the page
 * wants), elsewhere yes. Every other permission keeps what Electron gives without a handler (yes), so nothing that
 * worked before stops.
 * @param {(origin: string) => boolean} ours whether the asking page is the app's own (Studio's origin)
 * @param {{ log?: (line: string) => void, platform?: string }} [opts]
 */
export function permissionHandler(ours, { log = () => {}, platform = process.platform } = {}) {
  return (/** @type {any} */ _contents, /** @type {string} */ permission, /** @type {(ok: boolean) => void} */ done, /** @type {any} */ details) => {
    if (permission !== 'media') { done(true); return; }
    const origin = String(details?.securityOrigin ?? details?.requestingUrl ?? '');
    if (!ours(origin)) { log(`media: refused for ${origin}\n`); done(false); return; }
    /** @type {Array<'microphone' | 'camera'>} */
    const kinds = [];
    const types = Array.isArray(details?.mediaTypes) ? details.mediaTypes : [];
    if (types.includes('audio')) kinds.push('microphone');
    if (types.includes('video')) kinds.push('camera');
    if (platform !== 'darwin' || !kinds.length) { done(true); return; }
    void (async () => {
      let ok = true;
      for (const kind of kinds) {
        const got = await request(kind, platform);
        if (got !== 'granted') { ok = false; log(`media: ${kind} ${got}\n`); }
      }
      done(ok);
    })();
  };
}
