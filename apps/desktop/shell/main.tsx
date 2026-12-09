/**
 * The app's window: Studio's editor, as the open-source Studio is (its App, unchanged), and the chat in the column
 * Studio leaves for it (lib/host.ts `panel`). One page, one theme, one layer of dialogs over both.
 *
 * The timeline in a window of its own (`?pane=timeline`, studio ui lib/timeline-window) is this page too, opened by the
 * editor with no preload: it has no app behind it (no lopesfilmNative), so it is Studio alone, as in a browser, and the
 * bridge, the chat and the window's controls are left out (the bridge needs the app, and failed the whole page).
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './shell.css';
import '../chat/src/chat.css';

const timelineOnly = new URLSearchParams(location.search).get('pane') === 'timeline'
  || !(window as unknown as { lopesfilmNative?: unknown }).lopesfilmNative;

/* Studio's modules read the host as they load: the bridge (which sets window.lopesfilmHost) comes first */
const studio = () => Promise.all([
  import('lopesfilm/studio-ui/lib/ui-prefs.ts'),
  import('lopesfilm/studio-ui/App.tsx'),
  import('lopesfilm/studio-ui/components/FocusNav.tsx'),
]).then(([, { App }, { FocusNav }]) => ({ App, FocusNav }));

if (timelineOnly) {
  void studio().then(({ App, FocusNav }) => createRoot(document.getElementById('root')!).render(<StrictMode><FocusNav /><App /></StrictMode>));
} else {
  void import('./bridge').then(({ host }) => Promise.all([
    studio(),
    import('lopesfilm/studio-ui/components/WindowControls.tsx'),
    import('lopesfilm/studio-ui/components/fx/ClickSpark.tsx'),
    import('lopesfilm/studio-ui/lib/host.ts'),
    import('../chat/src/mount'),
    import('../chat/src/components/ModelPopover'),
  ]).then(([{ App, FocusNav }, { WindowControls }, { ClickSpark }, { applyStudioHost }, { mountChat }, { CanvasModelPicker, canvasWritingModel }]) => {
    host.canvasWriting = { Picker: CanvasModelPicker, selection: canvasWritingModel };
    applyStudioHost();
    createRoot(document.getElementById('root')!).render(<StrictMode><FocusNav /><App /><WindowControls /><ClickSpark /></StrictMode>);
    void mountChat(document.getElementById('of-chat')!);
  }));
}
