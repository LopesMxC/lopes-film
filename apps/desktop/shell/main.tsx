/**
 * The app's window: Studio's editor, as the open-source Studio is (its App, unchanged), and the chat in the column
 * Studio leaves for it (lib/host.ts `panel`). One page, one theme, one layer of dialogs over both.
 */
import { host } from './bridge';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from 'lopesfilm/studio-ui/App.tsx';
import { FocusNav } from 'lopesfilm/studio-ui/components/FocusNav.tsx';
import { WindowControls } from 'lopesfilm/studio-ui/components/WindowControls.tsx';
import { ClickSpark } from 'lopesfilm/studio-ui/components/fx/ClickSpark.tsx';
import { applyStudioHost } from 'lopesfilm/studio-ui/lib/host.ts';
import 'lopesfilm/studio-ui/lib/ui-prefs.ts';
import { mountChat } from '../chat/src/mount';
import { CanvasModelPicker, canvasWritingModel } from '../chat/src/components/ModelPopover';
import './shell.css';
import '../chat/src/chat.css';

host.canvasWriting = { Picker: CanvasModelPicker, selection: canvasWritingModel };
applyStudioHost();
createRoot(document.getElementById('root')!).render(<StrictMode><FocusNav /><App /><WindowControls /><ClickSpark /></StrictMode>);
void mountChat(document.getElementById('of-chat')!);
