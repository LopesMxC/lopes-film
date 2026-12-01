# @lopesfilm/desktop

## 0.3.2

### Patch Changes

- Move Notifications to Advanced settings. Show “Not connected” for Lopes.Film when signed out in the Agents list.
- Keep the assets drawer and workspace aligned with the chat divider while resizing. Show in Assets briefly highlights the canvas file in the library.
- 6ed82d0: Desktop: an agent installed as a beta or release candidate is compared by its version numbers
- dc1be1c: Desktop: an attachment path containing a backtick is no longer cut short in the prompt
- aff935f: Desktop: an attachment with an unknown extension is no longer sent with an empty media type
- Attach text, images and video references to canvas writing nodes. Organize compatible timeline tracks with undo, and keep picture and sound solo selections independent.
- 7c6bf43: Duplicate a project from the Projects menu to open an independent copy of its current edit in the same project group.
- 7c6bf43: Mark transparent HEVC exports as straight alpha so editors that honor the alpha mode blend soft glows and edges at the intended opacity.
- 7c6bf43: Keep editable subtitle font size, installed font, weight, color and outline when exporting a 剪映 or CapCut draft.
  Keep copied and rendered media linked when a 剪映 draft is renamed.
- 7c6bf43: Keep static rotation, opacity, and simple hard-edged rectangle masks editable in Jianying drafts. More complex clip effects keep their rendered appearance.
- 7c6bf43: Keep masks, crops and other rendered clip effects when exporting an editing project in automatic effects mode. Render the part used on the timeline and keep full-length footage for further editing, converting containers such as WebM when needed.
- c8a14b4: Desktop: a late chat record with a repeated id no longer duplicates a conversation or a turn
- b5f0130: Desktop: long pasted attachment names keep their extension and stay within the name limit
- 7c6bf43: Link Windows media files and folders even when a network share refuses system links. The project's references keep the originals in place and work for preview and export. Use Alt to toggle whole clips and their layers together in the Layers panel, or Shift to select a range by clicking or dragging. Lopes.Film's agent asks for sign-in when its credential is rejected and keeps technical service errors in its connection details.
- 7c6bf43: Open projects pick up changes to the timeline even if the system misses a file notification. The editor retries a failed refresh, keeps newer edits over older responses, and continues to refresh after a save and its recovery read both fail. Keep the editing timeline, film preview and canvas mounted at their own workspace sizes while switching between them.
- 7c6bf43: Always keep effects and include visible timeline subtitles when exporting an editing project. Use the Settings palette in the export dialog.
- 39027cf: Desktop: the first message of a resumed conversation only says history was cut when it really was
- 8b231d4: Desktop: undoing a turn restores a text rewritten to the same length within the same timestamp
- 7c6bf43: Load thumbnails for visible media cards before scanning the rest of the project. This keeps large projects from opening with an empty row of previews.
- 7c6bf43: Switching projects on Windows lets the destination draw after it comes forward. Open tabs and projects picked from the plus button no longer wait for a frame from a covered window view.
- Updated dependencies
- Updated dependencies [7c6bf43]
- Updated dependencies [7c6bf43]
- Updated dependencies [03168c3]
- Updated dependencies [7c6bf43]
- Updated dependencies [7344f84]
- Updated dependencies [7c6bf43]
- Updated dependencies [7c6bf43]
- Updated dependencies [7c6bf43]
- Updated dependencies [7c6bf43]
- Updated dependencies [454426e]
- Updated dependencies [7c6bf43]
- Updated dependencies [805c947]
- Updated dependencies [7c6bf43]
- Updated dependencies [27be758]
- Updated dependencies [7c6bf43]
- Updated dependencies [7c6bf43]
- Updated dependencies [7c6bf43]
- Updated dependencies [d23613a]
- Updated dependencies [7c6bf43]
- Updated dependencies [8ef4514]
- Updated dependencies [7c6bf43]
- Updated dependencies [c6bc8e9]
- Updated dependencies [7c6bf43]
- Updated dependencies [38b79d0]
  - lopesfilm@0.3.2

## 0.3.1

### Patch Changes

- Google Antigravity connection components install through the same visible terminal flow as other agents. A detected desktop app is distinguished from its separately installed ACP CLI.

- Chat drag-and-drop carets clear on drop, cancellation, focus loss, scrolling and Escape, while internal attachment moves keep their undo behavior.

- Layout → Edit layout opens a temporary editor for the current work mode. Move any panel into nested splits, swap panels, dock at workspace edges and resize live. Done saves the layout; Cancel restores it, with undo and redo while editing. The library retains its original UI without an extra header. Edit and canvas presets stay within their own mode, and canvas resizing preserves the current view center. Named layouts support import and export.

- Lopes.Film is available as a built-in agent with the same account as Services. Choose from seven Claude, GPT and DeepSeek models, and manage their visibility and order with live drag reordering. Advanced library categories use the same drag controls, with Media fixed first.

- Studio: Shift+E and the clip menu disable or enable selected clips with undo and redo. Jianying and CapCut drafts retain complete sources and editable trim handles. Transparent video exports preserve edge colors when resized or motion-blurred and retain frames across transparency changes.

- Undoing a chat turn restores its canvas boards along with its files. A turn that only changes the canvas can be undone too. Open boards refresh after the restore and forget undo steps that could bring back references to files the turn's undo removed.

- Desktop: support Google Antigravity as a coding agent via the Agent Client Protocol (ACP).

- Update the agent and packaging dependencies to a minimatch version that bounds glob-pattern preprocessing, fixing GHSA-g3hv-75wg-m249.

- Undo of a chat turn: the film goes back as the turn found it. Studio took the film put back for a write of the agent's and merged the turn's clips into it, so a clip came back whose page the undo had just moved to the trash.

- The Windows installer keeps the library's preview videos. They were left out, so a transition, effect, sticker or text card in the library showed only its still picture under the pointer.

- Updated dependencies [, , , , , , , , , , , , ]:

  - lopesfilm@0.3.1

- Desktop: a folder at the top of a Windows disk shows no place on its attachment card

- Discover shows its official offline snapshot on a new installation while checking the live skill index. Refreshes have a deadline, retain usable cached skills when one download fails, and can be retried in the gallery. Pinned file manifests avoid GitHub's anonymous API quota and detect incomplete downloads. Older responses no longer erase a newly refreshed skill list.

- Desktop: hovered message times do not read "60 minutes ago" or "24 hours ago"

- While Lopes.Film is not in front, the system says when the chat's agent has finished a turn, stopped with an error, or waits for your answer (a question or a permission). Clicking the notification brings the window back on that project's tab; the taskbar button flashes on Windows and the Dock icon bounces on macOS. Settings › General › Notifications switches them off. An error is shown without your home folder, keys or email addresses.

## 0.3.0

### Minor Changes

- A voice chosen in the assets drawer's Voices is a reference in the chat: its pill names the voice and its service, and the agent is told how to make the voice-over in it, or that its service is not connected yet. Clicking the pill opens Settings › Services.

  With the assets open over a conversation, a bar above the composer goes back to it, and says when its turn is still running. The assets meet the composer without a gap.

- The manual is a page: what a film is, and Lopes.Film's own skills, which hold the rest. `edit` says how a film is made and seen, `media` how its music, sounds and pictures come from the library or a service, `canvas` how the canvas is read and changed. Every agent has them, always on and in no library, and reads one when a task needs it: `lopesfilm skill <name>` prints it with the command as it runs there. The desktop app's own agent starts from a short prompt (where it is and how it talks with the person) with these skills listed after it, in place of the whole manual.

- The chat's notices are one kind of card on the composer, rising in, each with its mark (information, warning, error), its words, what to do about it and a close button where it can be left: an agent that cannot be used any more, a turn that failed (with Copy diagnostics, Switch account), a balance run out, a message waiting for its turn, the context almost full, and Studio's own trouble (ffmpeg, its browser), which was a strip over the chat. Undoing a turn is asked on the composer too, not in a dialog over the window. Studio's installed skills are listed in this order: All, Imported, System, Community, Agents' own.

- Every skill has a uid, whose it is and its name: `lopesfilm/keynote` for Lopes.Film's, `river/keynote` for one added from River's GitHub (`gitlab-<group>/…` from GitLab), `local/…` for one made here or added from a folder, `project/…` for a project's own. The owner is read from where the skill came from, never from what it says of itself, so none can pass for Lopes.Film's. Names can repeat: two skills of a name are had side by side, each turned on and off, opened and removed by its uid, and the same skill added again replaces only itself. An agent, which reads skills by name alone, is given the first of a name by it (the project's, then the person's, then the official one) and the others as `owner-name`. Lopes.Film's own skills are `lopesfilm/edit`, `lopesfilm/media` and `lopesfilm/canvas`. `lopesfilm skills` lists skills by uid and `lopesfilm skill <owner/name>` prints one. In Studio's library each installed skill is a line with its uid under its title, in parts headed with their counts, Import beside the search; a search finds a skill by its uid too.

- The library's installed skills are sorted by whose they are: All, Imported (the person's own and this project's, with Import first in the desktop app), Lopes.Film (its system skills and the community's installed) and Agents (the skills the person's agents have of their own). Lopes.Film's system skills, `edit`, `media` and `canvas`, are listed there with a title and a summary in each language, and each can be turned off: one turned off is given to no agent, and the desktop app's own agent is no longer told to read `edit` when it is off. Agents are given them in that order, edit, media, canvas.

- In the app, translating subtitles is your agent's work: Studio asks the agent you last chatted with (or the first one ready) to translate the lines with its own model, in a session of its own where it may only answer. With no agent ready, a service connected for translating does it; outside the app, that service does it as before.

- The chat's last reply has Undo at the end of its footer: once confirmed, the project's files go back to how the turn found them (what it added goes to the trash), the turn leaves the conversation, and its message is back in the composer, its pills too; the agent is told with the next message. It replaces the note under a reply that listed the files the turn removed.

### Patch Changes

- Desktop: the Community's "Use it" and "make one with the agent" now close it, putting the person at the conversation. A skill only added keeps the Skills page open, where the person sees it.

- On Windows, looking for the agents holds the app about half as long: each agent's program is looked for once per look instead of twice, and the thousands of files that aren't there are told without making an error for each.

- Chat: on macOS, every agent runs the app's own `lopesfilm` command, on the Studio beside it, even when its shell reads the person's shell profile again and finds another `lopesfilm` first (an older one installed globally, on their own Studio). Codex, Cursor and CodeBuddy did that. The app now names its command by its whole path, in what the agent is told and in all the command prints, and Codex keeps the app's PATH for each command.

- In the dark theme what is picked or read is brighter and what is only there steps back, in Studio and the chat: brighter text, dimmer secondary words, a brighter picked row and picked track. A track's head reads in two parts: what the row holds, a dim mark on the left, then its switches (lock, hide, mute, solo) in their own columns, brighter at rest and the accent when on.

- A film page that draws a 2D canvas stroke by stroke through `ctx.filter = 'blur(…)'` no longer freezes the computer. On a Mac, Chromium's Skia Graphite GPU path took 7 to 9 GB for one such frame. Thumbnails and exports draw without Graphite. The Mac desktop preview submits smaller batches to the GPU, keeping both 2D Canvas and WebGL accelerated in films such as One Prompt. Each browser Lopes.Film starts to draw pages is also watched, and ended when one of its processes holds more than a quarter of the machine's memory; such a page is not drawn again until it changes, and an export of it fails saying why instead of starting again. A thumbnail browser that crashed is replaced at once. When the app's Studio stops again and again right after starting, it is started again later each time, up to a minute apart, instead of every second.

- Chat: a conversation whose agent can't reopen its earlier session no longer goes on with a blank memory. The agent gets the conversation so far with the next message, and the chat says so. And a conversation list that couldn't be read when the project opened (Studio still starting) is read again before it is written, so it is never replaced by an empty one.

- Desktop: a Codex inside an app (Codex.app, ChatGPT.app) now says its version when asked, not the old label the app may keep around the program — Settings and the doctor report the version that answers, and "not supported" messages no longer name a build that is not running.

- The chat's composer no longer has a Community button: skills and examples are in the library.

- An empty project's home has "Start from an example" beside "More skills".

- The film inspector's Advanced tab offers motion blur, samples per frame, and shutter for video exports. A page clip can put its own controls in Advanced when it declares them as component properties.

- The skills and examples window is gone. An empty project's "More skills" opens the library's Skills on Discover, and "Start from an example" opens the projects window's Examples. Skills open on Discover with a new icon, a skill's page opens in the library, and the skills your agents installed themselves are listed under Installed. An example's buttons read Reference and Copy, and say what each does under the pointer.

- Desktop: a long command an agent asks leave to run no longer covers the chat. The card's text scrolls in its own box, so Allow, Don't allow and the message box stay in view; the card can be collapsed, and its close button answers Don't allow.

- Studio and the app's chat have one palette, light and dark, on a cool gray (a soft charcoal in dark). Backgrounds step up plainly from the window to the panes to what is raised over them (cards, menus, dialogs), with fields, hover, pressed and selected the same on every layer; text has three levels and lines two. The main actions are ink, near black in light and near white in dark; one teal accent marks what is selected, current or focused: progress, the timeline's toggles and the frame on the picture, with switches turned on a step quieter. The tab or the place picked among others (the inspector's tabs, the library's categories and its rail) is the accent on a raised fill. On the timeline, each track is a square band of its own from its head across, a quiet step off the panel under it and apart from the next by a narrow gap of that panel; its clips are each a quiet color by kind (video, image, page, text and captions, and one for every sound) under white words, with its waveform drawn lighter over it; the playhead and a picked clip's frame are white (ink in light), the track of a picked clip is a shade brighter, and a picked gap between clips is not drawn (its menu works as before). A track's sound switch is a pair of headphones, and solo is a plain S; the timeline's switches go snapping, the main-track magnet, then linkage. A button that cannot be used now is plainly dimmer than one that can, and the panes' top bars are 40 px tall, level with the tabs beside them.

- Previewed relative audio links from chat inside the app, using Studio's project file service instead of opening Studio's page in a browser.

- Studio: record sound from the microphone on the timeline. The microphone button on the timeline's toolbar starts recording; while it records, the toolbar shows the time recorded, a level meter, Stop and Discard. Stop saves the recording as a WAV file in the project's assets, where it shows in the media, and puts it on a sound track where the playhead was when recording began, so it can be used at once. Discard keeps nothing. A microphone that is not allowed or not there is said in one sentence. The desktop app on macOS may use the microphone and says why when it first asks.

- The chat folds only the steps that finished; a step still running stands under them with its clock, and joins the count once it is done. The manual and Lopes.Film's own skills name the command as `lopesfilm`, which is the app's own where an agent reads a skill from its file, and the command as it runs when printed (`npx -y lopesfilm@latest` through npx).

- The manual no longer tells agents to render: they check with `lopesfilm look`, and the person exports from Studio. The desktop app's own agent gets a shorter prompt that says each thing once, without the manual's `open`, since Studio is already open beside it. A reply made on the person's own key shows the key icon from the agent menu.

- Skills: Discover shows the lopesfilm/skills index as it is now on GitHub, read as Studio starts and again behind it each time it opens, and no longer a copy that came with Lopes.Film, so a skill added there shows and one taken away is gone; while it is first read, its tiles' places show, never an empty page. Without a connection it shows what it last read, and says so. An empty conversation's cards are Discover's skills too, and one can be tried there before it is installed. Installing a skill downloads it at the version Discover shows, and it stays that version, offline too; when a newer one is out, the skill says so and Update brings it, the old one going to the trash. A skill taken out of Discover stays installed and working, marked as no longer there. The ten starter skills are retired. `lopesfilm skills` lists the installed ones as installed.

- Chat: files an agent's turn removes from the project (footage, sounds, pages) can be put back. Under the reply, one click puts them back as the turn found them. The app keeps a hard link to each file as the turn starts, which takes no space. It lets the links go when nothing was removed, when the files are back, or a few turns later.

- Turn log: a long turn's log no longer freezes the computer. Pictures in a log are kept as files instead of inside its lines, very long texts are cut, and past its most a log stops keeping the agent's updates and says so. A running turn's log is read on from where the last read stopped, a long one as its prompt and its last events, and only the lines in view are drawn, so tens of thousands of events open at once and scroll smoothly.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.3.0

## 0.2.7

### Patch Changes

- Chat: `@` is the one menu: moments, files and skills. Every skill is there with what each does, and picking one names it in the message, as the Skills button does. Typing `/` opens nothing: the agent's own commands (`/review`, `/mcp`…) are no longer listed, and one typed by hand still goes to the agent as typed. With many files, the skills after them keep their rows, and the arrow keys keep the row they are on in view.

- Settings › Agents says when Claude Code is older than the one Lopes.Film was tested with (2.1.308), whose model menu may then miss the newest models, and gives the command that updates it the way it was installed: npm, pnpm or bun, its Homebrew cask, or its own installer (`claude update`). The Claude app's own copy is updated by the app.

- Chat: when a DeepSeek Harness model needs an API key this computer doesn't have (only a DeepSeek account is signed in), the chat says so in the app's language instead of showing DeepSeek Harness's own words, and offers a model of the account in its place. Once picked, that model is DeepSeek Harness's from then on, in new conversations too.

- Studio: a project whose film.html goes missing while its folder is still there stays open. An agent that deletes film.html and writes it again a while later no longer closes the project's tab and stops the agent with it. The picture says film.html is missing, and that it may be being rewritten; once it is back, everything goes on as before. A project whose whole folder is deleted or moved still closes. (#304)

- On Windows, opening Settings or the chat's agent menu no longer holds the app for a second or two each time: the apps Windows has registered are read in the background, and the last reading is used meanwhile.

- Keenable for web search and reading pages, under More in Settings › Providers, beside Brave Search and Tavily. It works without a key, so Connect connects it at once; a key added afterwards lifts its limits. Like every provider it serves nothing until it is connected, and the ? beside "Web search" in its row says that the searches and the addresses read go to Keenable.

- A picture opened in the chat opens in a light viewer: the window dims, the picture shows at its own size in the middle (at most nine tenths of the window), and Esc, a click beside it or × closes it. Download is in its right-click menu. The full-window frame with its name, size, Fit / 100% and Download is gone for pictures; video, sound and documents open as before. An Esc pressed just after one that closed a viewer no longer stops the running turn.

- Chat: the things a message points at can be dragged to another place in the sentence, between any two words; a line shows where one will land, and one undo puts it back. Files dropped from Finder, pasted or picked with + now sit in the sentence too, where they were let go or where the cursor was, with their thumbnail, instead of in a row above it. The agent reads each file's path where its pill is, and gets the pictures in that order.

- Expired agent skill sessions now remove only their own links and files, never the real skills those links point at.

- Chat: when an agent's turn ends with film.html gone, its reply says so and offers one click: "Restore film.html as it was before this turn". It puts back the film the turn started from, and never writes over a film.html that came back meanwhile. A turn that deletes film.html and writes it again offers nothing. (#304)

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.2.7

## 0.2.6

### Patch Changes

- An agent whose process ends before it answers, without a word, is no longer blamed on the network. The chat names the command that was run and the code its process ended with, as in "Its process ("…\dsh\lib\cli.js" --profile acp) ended with code 0.", so a wrong program is plain to see.

- Windows: DeepSeek Harness installed with npm starts in the chat. The app's own Node now starts an agent's program as the main module, as Node would, so a program that runs only when it is the main one (DeepSeek Harness's `dsh`) no longer exits at once without a word.

- Enable Cursor's parameterized model picker and refresh agent options for the selected model before the first message. Show native effort choices, including Default, apply them to the conversation, and update the menu when the agent reports new options.

  Reset model-specific settings on a model switch and hide the old model's speed and effort choices while the new options load. Reassert Cursor's selected model before applying only the parameters it currently supports, and show the rejected setting when configuration fails.

- Identify connection components separately from installed desktop apps, open Claude for Code setup, and use a single installation-folder picker to find an existing connection program. Put a help icon at the end of each agent's description, opening connection instructions, manual location and opt-in diagnostics in a dialog. Keep connection actions and visibility switches directly accessible. Discover agents in the background and publish each result immediately, prioritizing enabled agents and checking sign-in only for those in use. Load model options only for the selected agent. Refresh connections re-reads configuration, renews idle sessions and model menus, and clears errors from the previous configuration without interrupting running turns. Discovery and protocol checks do not send model test requests.

- Restore the agent sign-in button when its login terminal closes, and let the user cancel waiting for sign-in from Settings.

- Keep agent model and effort submenus inside the window when their options change or the window is resized, with scrolling for tall menus.

- Switch account for the chat's agents. Claude Code keeps its own sign-in, apart from the Claude app's, so switching accounts in the Claude app did not change the one Lopes.Film used. Settings → Agents now has Switch account: Claude Code, Cursor and MiniMax Code sign out with their own command and open their sign-in for another account, and their chats carry on with the new one; the other agents say where they switch (the Codex app, the DeepSeek Harness app, or the agent itself). A turn that fails for its account (signed out, an expired or refused sign-in, an organization that turned off Claude subscription access) offers Switch account and names the account signed in. Cursor's row shows its account's email.

- Agents installed with nvm, fnm, mise, Volta, asdf, Bun or pnpm are found even when the login shell does not answer, and on Windows those installed under fnm. Closing a chat stops the agent's own program and its MCP servers too, not only its adapter. On Windows, a `%` in a word given to a `.cmd` agent stays as it is.

- A conversation remembers the agent it used, and its model and effort. Opened again, after a restart too, it goes on with them, instead of switching to the agent last picked in another project. When that agent is switched off or signed out, the chat says "This conversation used X" above the composer and the next message goes to the agent picked. A new conversation still starts with the agent picked last.

- A GitHub Copilot reply names its model at the bottom, as the other agents' do. When Copilot's session lists no models (on some accounts it offers only its mode and Allow All), the model is the one Copilot's own record says answered the turn, such as "GPT-6 Luna", where before only the time showed.

- The desktop app takes the security fixes in its dependencies: Electron 44.9.3, and the patched versions of the libraries the agents' connections use (undici, body-parser, ip-address, fast-uri and zod).

- DeepSeek Harness's app for Windows starts in the chat: its `dsh.cmd` runs a script inside the app's own archive on the app itself, so the chat now runs that shim as it is instead of the script it names, which ended at once.

- DeepSeek Harness shows its work in the chat as it goes. Each command it runs, file it reads or writes, search and web lookup now shows as a step the moment it starts, as with the other agents, instead of only "Working" until the whole reply appears at the end.

- Chat: Esc pressed again just after it closed Settings, or held down, no longer stops the agent at work. Settings gives the focus back to the chat as it closes, so the second Esc landed in the chat and stopped the turn without a word. An Esc in the chat a moment later still stops it.

- Detect completed agent sign-ins promptly by bypassing cached signed-out status while waiting, checking immediately and then every second, and prioritizing sign-in checks when the app regains focus. Share in-flight checks and keep slow background scans from overwriting newer login results. Point the DeepSeek Harness download link to its official website.

- macOS: closing the window while it is full screen leaves full screen first, then hides the window, so no empty black Space is left behind. Clicking the Dock icon meanwhile keeps the window open.

- DeepSeek Harness: each model in the menu is its name, then where it runs ("DeepSeek-V4-Pro · DeepSeek Account"), and the chosen one shows as its name ("DeepSeek-V4-Pro"), not "DeepSeek Account".

- Own key: a key is sent over http:// only to this computer (localhost, 127.0.0.1, ::1), as the form says. Any other http:// address is refused before the key is sent in the clear.

- Own key: an address that answers with a web page instead of the API (a site, or a sign-in page in front of one) is said so when the model is checked, instead of its HTML filling the form, and a page that answers 200 is no longer taken for a model that works.

- Windows: a file's preview in the chat opens below the window's buttons, so its close button is no longer right under the one that quits Lopes.Film.

- A read step in the chat names the file it read, whichever agent read it. Claude Code's ended as "File", OpenCode's and Copilot's as a long path cut short (OpenCode's without its drive) and Cursor's sometimes as the whole path; each now shows the file's name, as Codex's does.

- On Windows, deleting a project, a file or a skill says it goes to the Recycle Bin (回收站, ごみ箱, Papelera de reciclaje), where it does go, instead of the Mac's Trash.

- Windows: folders with Chinese (or other non-English) names on the PATH, and the other variables Windows keeps for the person, reach the agents as they are. On a Chinese Windows they came out garbled (`E:\软件安装` read as `E:\������װ`), so an agent installed into such a folder while the app ran was not found, and "Why isn't it found?" listed the garbled folder.

- Desktop: a click on the timeline's ruler moves the playhead and a drag scrubs, as in other editors. To refer a moment to the chat, ⌘-click the ruler (Ctrl-click on Windows), the key that draws a box on the picture; ⌘-drag refers a span. While the key is held the cursor turns into a crosshair and the moment under it is drawn.

- In the app, with no project open, the logo at the top left opens Settings. The projects window's shade covered it, so a click on it did nothing. The top bar now stays above the shade, in the window's color.

- Asking an agent how it signs in stops everything it started afterwards, as closing a chat does: on Windows, an agent behind `cmd.exe` was left running.

- Keep running tools in the same conversation rows and groups when they finish, with matching typography, icons and spacing. Tool counts and separators follow the visible labels without blank padding. Keep the complete hover toolbar on its own row below a visible status, and omit empty status rows so the toolbar stays close to the reply. Fold a finished turn into its Worked line as soon as it ends, keeping the reply where it was, and preserve the turn's reserved height until the next turn or viewport resize. A lone step that made a picture or sound stays a step summary, so its result never disappears when another step joins it.

- The desktop app's network library, undici, is updated to 8.12.2 for its security fixes: a server can no longer crash the app by renegotiating TLS, and certificate checks are no longer skipped when connection options are dropped.

- Find the agent programs bundled with OpenCode and GitHub Copilot on Windows, and DeepSeek Harness installed in a custom folder. Recognize registered desktop apps outside their default folders, including MiniMax's icon-only registration, so an installed editor is distinguished from a missing command-line agent. Choosing the DeepSeek Harness, OpenCode, or GitHub Copilot desktop executable now locates its bundled or app-managed agent. Find MiniMax's Windows CLI at its install root and keep its own launcher so native SQLite uses the correct Node runtime. An agent that cannot be found is no longer described as not installed.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.2.6

## 0.2.5

### Patch Changes

- Desktop: DeepSeek Harness is one of the agents the chat can connect, its `dsh` program over ACP like the others, found inside its desktop app too. The chat's menu lists models an agent offers in groups, each with its group's name.

- The app's own ffmpeg is FFmpeg 8.1.2 on a Mac and 9.0.2 on Windows (was 6.0 and 6.1.1). FFmpeg 6 wrote ProRes 4444 whose transparency editors read as opaque, so rendered pages came into 剪映 and other editors on black.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.2.5

## 0.2.4

### Patch Changes

- The app's own agent (your own key) keeps a long conversation going when it looks at many frames. Pictures keep their full quality. A request carries the pictures of the agent's latest five reads, and at most 32 MB of them; an older one is left out of the request with a line naming its file, so the agent can read it again (the conversation keeps them). A model service that refuses a request as too large (HTTP 413, a proxy's page included) is tried again at once with half of the older pictures left out, and says so in the chat; before, every message after it failed the same way. Settings › Agents says that the agent's rules are the project's own AGENTS.md.

- Updated dependencies [, ]:
  - lopesfilm@0.2.4

## 0.2.3

### Patch Changes

- Agents use your system's proxy. When a proxy app turns on the system proxy (on Windows or macOS) and you have not set HTTPS_PROXY yourself, Lopes.Film gives the agents that proxy as HTTPS_PROXY, HTTP_PROXY and NO_PROXY. Codex no longer waits through five WebSocket timeouts before your first reply.

- Choose cover images when adding skills, and replace or remove covers for your own skills from their details.

- Settings › Agents: Codex's Install opens chatgpt.com/download, where its app and command line are.

- Desktop on Windows: Codex starts for people who have the Codex app. Lopes.Film used the codex.exe inside the app's Microsoft Store folder, which Windows lets no other program start ("Access is denied"); it now uses the copy the Codex app itself starts, in %LOCALAPPDATA%\OpenAI\Codex\bin, and never a program inside a Store app's folder.

- Restore the media pane's right-click menu when the library or a folder is empty, including over the empty-state message. Existing file and folder menus keep their own actions.

- Desktop: the menu bar speaks Studio's language, in each of its five, every item in it, and changes when Studio's does. So do the dialogs of Check for Updates. Before Studio is up, the menu takes the system's language.

- Projects: one click on "New project" makes the project and opens it, named Untitled (Untitled 2…); rename it later. Going back to Projects no longer spins forever: a card whose picture is still being drawn shows its color and asks again, instead of holding Studio's connections while the next page waits, and a list that can't be read says so, with Try again.

- Keep live film, file, history and export updates connected after a project is renamed, and send the desktop agent to its new folder. Wait for active agent work and running or queued exports to finish before renaming a project.

- Refresh the open skills gallery after adding a skill, without reloading the page.

- Desktop: Start again, under an agent waiting for its sign-in, opens the sign-in window again; before, closing that window early left the agent waiting for 15 minutes.

- Skills are installed, then kept on or off. Installed lists yours first, then the Lopes.Film skills you installed, this project's, and your agent's own (off until you turn one on). Each has a switch: on, an agent takes it up whenever it fits; off, no agent gets it. Discover is Lopes.Film's catalog: install one to use it. A skill opens as a page with its preview, what it does, a switch, Uninstall (or Move to trash for your own), and Try now, which starts a new conversation with the skill named. `lopesfilm skills` lists the same skills agents get. A skill named in a message is for that message only; its instructions go to the agent once per conversation, unseen in the chat.

- On Windows, Open in Settings → General → Storage shows the projects folder again, and the button no longer looks greyed out. In the app, the top bar's "…" menu is now one Export button with an export icon; "Use this frame as the cover" and "Reveal in Finder" (Explorer on Windows) are in the project tab's right-click menu. A tab's close button shows a background when pointed at, without a tooltip.
  The timeline's preview axis starts off: the picture stays at the playhead until you turn it on.

- Projects and tabs keep in step. A project deleted (in the Projects window, another tab, by an agent) or whose folder is gone closes its tabs without asking, all of them together, and the front goes to a tab that stays; none of them comes back with Reopen Closed Tab. The Projects window never stays on "Creating project" or "Opening project", reads the list again whenever it is shown, and has the tabs in its top bar while any are open. Closing the last tab starts the next launch on the Projects window. Changes to the projects list made at the same moment (several deleted together, one made meanwhile) all hold, and a rename shows in its tab's title.

- Desktop: on Windows, Install and Sign in open their PowerShell window again; before, the window never appeared and the installer or sign-in never ran.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.2.3

## 0.2.2

### Patch Changes

- Desktop: agents work for people who installed only the maker's app: Claude Code and OpenCode from inside their apps, and an Install button that runs the official installer for the others. The Cursor editor is never started in place of Cursor's agent.

- Keep desktop agent names and installation links in one list so Chat and installation discovery stay consistent, preserving existing agent behavior.

- Keep Final Cut Pro subtitles white with a black outline and a soft shadow. Correct Basic Title font scaling so subtitle size stays proportional in low-resolution, 4K and portrait sequences.

- Desktop: when the app's own agent tries a model service again after waiting, the chat says so.

- On macOS, an update that is ready now installs when you quit even if you open Lopes.Film again right away. Opened while the update is still being installed, Lopes.Film waits for the install to finish and then opens as the new version. If an install did not happen, the next launch installs it in a small window that says so, then opens as the new version. The update notice says what happens when you quit.

- Desktop on Windows: agents start again. The variables read from the registry are expanded as Windows does (REG_EXPAND_SZ ones only) before they are handed on, so Codex finds `cmd.exe` through `ComSpec`.

- Updated dependencies [, , , , , , ]:
  - lopesfilm@0.2.2

## 0.2.1

### Patch Changes

- Desktop: a chat turn that fails says why (the model service didn't answer, the context is too long, and others) instead of "Internal error".

- A turn whose agent waits five minutes on its model with nothing coming (CodeBuddy, its connection hung) is stopped and says why. Why a turn failed still shows after Lopes.Film restarts: the last one's above the composer, an older one's on its Interrupted. Agents are asked whether they are signed in less often, in a folder of Lopes.Film's own instead of your home folder, and none is left running after Lopes.Film quits.

- The agent menu always shows Model and Effort. When an agent offers no choice of one (GitHub Copilot picks its own effort), the row shows the one value it uses, or "Default".

- An agent's menu shows each choice once. GitHub Copilot lists its model "Auto" twice, and both showed, ticked.

- An agent refused for your plan, not your sign-in (Kimi: "403 Your current subscription does not have access to Kimi Code"), now shows its own words and stays signed in, instead of asking you to sign in again and again. A turn an agent ends without saying or doing anything (older Kimi, on a plan that does not cover it) is said so instead of left empty.

- Signing in to an agent in Terminal is waited for 15 minutes instead of 5, asking only that agent meanwhile, so a sign-in that takes a while on the maker's site is still noticed. Cursor is found when its installer named it `agent` only.

- The chat takes any number of files in one message, and folders too. A file or folder dragged in from your disk stays where it is: the message gives the agent its path, and the agent copies into the project only what the film uses, so Studio's media no longer fills up with everything you dropped. A file pasted from the clipboard, which has no path of its own, is kept in the project's `.film/attachments/`. Up to 20 pictures go to the agent with a message, the pictures of what you pointed at in Studio first; the rest go by their path.

- The chat leaves more room under its last message, and the way back to the latest is a round down arrow above the composer.

- CodeBuddy works as its China edition: it is started that way unless your shell sets CODEBUDDY_INTERNET_ENVIRONMENT yourself, and its install link is the China site's. A turn an agent gives up on now shows the agent's own reason (CodeBuddy's network error, say) instead of an empty reply. Signing in in Terminal runs in a folder of Lopes.Film's own, so CodeBuddy no longer warns about trusting your home folder. Two models an agent names alike (CodeBuddy's "Hy3") are told apart in the menu.

- Desktop: Codex connects once it is found, with no sign-in from Lopes.Film; it is signed in in Codex itself. An agent's failure says why: what the agent said, or, when it says nothing, the step it stopped at, how its process ended and what it last wrote, and a start that fails is in the turn's log too. Codex's reconnects ("Reconnecting... 2/5", "waiting for network") show in the chat as it retries, and a message its model service refuses fails the turn with the reason instead of showing it as the reply; a model the Codex on the computer is too old for says to update Codex or choose another model.

- A Cursor that is signed out now says so at once ("Cursor is not signed in. Sign in under Settings → Agents.") instead of waiting minutes on a sign-in page it opened in the browser by itself.

- Footage is decoded on the graphics chip on every system: VideoToolbox on a Mac, Direct3D 11 (then NVIDIA's decoder) on Windows, and VA-API (then NVIDIA's) on Linux. This covers the fast-seeking copies, the preview's proxies and the files an editing project converts. Each decoder is tried once on a moment of H.264 and used only when its frames match the processor's pixel for pixel. If it fails partway, the work is done again without it.

  Footage the render's browser can't decode no longer stalls an export: ProRes, which no browser plays, and HEVC on a computer without a chip for it. Before rendering, such footage is converted to a copy the browser plays, keeping its transparency when it has one. A film with ProRes footage used to take about thirty seconds a frame and showed none of it.

  `lopesfilm doctor` says which encoders and decoders ffmpeg uses on the chip, and which video codecs the browser decodes there.

- A diagnostic report to paste into an issue. `lopesfilm doctor` checks what Lopes.Film needs on this computer: Node, ffmpeg, the browser films are drawn in and whether it uses the graphics chip, Studio, the data and projects folders, and npm. It also shows which agent ran the command and the last errors in Studio's log. Settings → General → Copy report copies the same report, plus what the browser Studio is open in can do. In the desktop app, it adds each agent's program, version and state. Paths in your home folder show as ~; the report has no keys, accounts or projects.

- Diagnostics move to Settings → Developer, which Studio now shows outside the desktop app too. Studio and the desktop app keep what went wrong (an agent that did not start or answer, or whose process ended by itself; an export that failed; an error Studio did not expect) in `logs/problems.jsonl` in Studio's home: the last two weeks, at most 500, with home paths, keys, tokens and email addresses taken out. The copied report (and `lopesfilm doctor`) ends with the last week's problems. Export writes a diagnostic file to the exports folder: the report, the problems, the end of each log, how the failed turns went (what was said only if you ask for it), and Codex's own warnings and errors around its problems. Settings → Developer lists the recent problems. In the desktop app, a message that failed has "Copy diagnostic report" beside its error, and so does an agent with a problem in Settings → Agents.

- Exports leave the computer usable, and do less work twice:

  - **Fewer browsers.** A render opens one browser per performance core minus one, as many as the memory free right now can hold with 2 GB to spare, and at most four. Before, a Mac with 16 GB opened five and could run out of memory. A short render opens one.
  - **Lower priority.** Exports and `lopesfilm render` run below the apps you're using, along with every browser and encoder they start. This now holds in the desktop app too.
  - **Your film's frame rate.** A platform preset exports at the film's own rate, up to the most the platform shows. A 30 fps film is no longer drawn at 60 for 哔哩哔哩 or YouTube.
  - **One render for same-size presets.** Platforms that take the same picture, such as 抖音, 快手 and 视频号, are drawn once and their files cloned.
  - **Faster PNG frames.** Alpha videos and editing-project exports take their PNG frames with fast compression. The pixels are the same, and the frames come two to four times sooner.

- Exports leave more of the work to the Mac's media engines, so the computer stays usable while they run. ProRes exports, and the pages an editing project carries, go through the ProRes engine, about three times as fast with a quarter of the processor. `lopesfilm render` writes H.264 on the graphics chip, as Studio's exports already do. The copies a render makes of slow-seeking footage, and the preview's proxies of heavy footage, are decoded and encoded on the chip too. H.264 and HEVC from the chip get a key frame every two seconds instead of every twelve frames, which looks better at the same size. Where the chip can't do something, the processor does it as before.

- Keep footage audio connected to its own picture in Final Cut Pro exports, preserving source trims, volume and disabled audio. Export separate sound as audio-only clips.

  Match exported audio roles to Studio’s displayed row numbers, including overlapping clips and empty rows, and assign dialogue, effects and music roles to mixed stems. Keep Voice and Footage in separate dialogue subroles so they can be soloed and exported independently.

  Write audio volume keyframes without unsupported interpolation attributes so Final Cut Pro imports faded audio correctly.

- Export editing projects for Final Cut Pro as FCPXML with their media, the main picture track on the primary storyline, connected overlays and separate audio clips or mixed stems. Separate audio clips retain Studio's row grouping with an audio role per row. HTML pages render as ProRes clips with alpha; subtitles are included as editable title clips above the picture tracks with a separate SRT copy.

- Files, pictures and folders attached in the chat look the same in the box you're writing in and in the message once sent: a 40px square for a picture or video, a card as tall for anything else. A folder's card says where it is, and clicking it shows it in its folder.

- Settings → Agents: Kimi's Install button opens the install guide of Kimi Code CLI.

- Desktop: the thinking effort picked in the chat reaches the agent after a model change, even when the agent resets it to its own default when the model changes.

- A web page picked in the media pane now plays as smoothly as the film in the viewer. The page draws its own frames, one per frame of the project's frame rate, instead of waiting on a message from the editor for each one, so a busy editor no longer makes it stutter. Pausing stops on the frame on screen, and the timecode and the position bar match it.

- Desktop: Gemini CLI is no longer one of the chat's agents. Google stopped serving it to personal accounts on June 18, 2026; Gemini models are still there through Your own key and as a media service.

- Desktop: the app's own agent waits up to 15 minutes for a model that thinks quietly before answering, says it is waiting after 2 minutes, and its failure says the real time.

- Desktop: each of your own models takes its context length in Settings, so the agent compacts before the model's own limit instead of at 128K.

- Studio's preview draws web pages at the size the viewer shows them. A page that sizes its canvas or 3D by the device pixel ratio, as the protocol asks, now draws only the pixels you see instead of the film's full size scaled down, so heavy pages play more smoothly and look the same. Going fullscreen loads the film again behind the picture at the new size. Turn it off under Settings → Playback → Draw pages at the viewer's size. Exports always draw at full size.

- Studio renders what plays late. While the film plays, Studio notes where the viewer can't keep up, such as a page heavy with 3D or many videos at once. Once you stop, it renders those stretches in the background at low priority, and from then on they play smoothly from the render. Paused, scrubbed or edited, the viewer still shows the live film, and any change to the film or its files renders them again. A line under the timeline's ruler marks each stretch: red plays late, yellow is rendering, green is rendered. Turn it off under Settings → Playback → Render what plays late. Exports always draw the film itself.

- A project can have a cover of its own in the projects list: pick a picture from a project's "…" menu, use the frame under the playhead from the editor's "…" menu, or set one of the project's pictures from the asset pane. "Use the automatic cover" goes back to the film's own picture.

- Projects now shows every project in your projects folder, one folder each, including the ones an agent made there or you copied in; one you delete from the folder leaves the list. Projects you opened from elsewhere stay in the list too, and a project's … menu has Reveal in Finder (Explorer on Windows) to show where its folder is. Settings → General → Storage calls it the projects folder. When you change it, or set it back to the default, Studio asks whether your projects move with it: moved, each folder goes whole (across disks it is copied, then the old one goes to the Trash); left behind, they stay where they are and in the list.

- Open Settings from the native menu with Command-comma on macOS or Control-comma on Windows and Linux, including when no project is open.

- Any tab can rename its project, not just the one in front: right-click it and choose Rename, or double-click it. A tab's name being edited now shows its selected words plainly.

- Studio's preview plays smoothly and in sync. The film now draws its own frames while it plays, once per frame of the film's frame rate and timed to when each frame reaches the screen, from a clock that follows the sound as you hear it, output latency included. It no longer waits on a message from the editor for every frame, so a busy editor or a slower computer no longer stutters the picture. Videos play by themselves and are eased back into step instead of being paused and sought again and again. Footage inside a web page that seeks its video frame by frame now plays at its full frame rate while the film plays, and still lands on the exact frame when you stop. The editor does far less work while playing: the playhead moves on its own, and the timecode and subtitles update only when they change. Changing speed, soloing a track or editing during playback no longer stalls the picture. Exports are unchanged.

- Dragging the playhead along the timeline is smoother. The picture follows every frame instead of 25 times a second, and so does the timecode under it. The playhead line moves without making the editor lay its whole page out again, and the rest of the editor updates a few times a second until you let go. Zooming the timeline no longer redraws every waveform at each step: each one is redrawn once the zoom stops, a few per frame, so a film with hundreds of sounds doesn't freeze when you zoom.

- Keep the outgoing project visible until its replacement is ready when closing a tab, avoiding an empty-window flash.

- Footage the browser can't decode now shows everywhere a film is drawn, not only in exports: `lopesfilm look`, posters, stills and slides, Studio's film cards, and page thumbnails. This covers ProRes, and HEVC on a computer without a chip for it. Each place draws it through the same copy an export makes. Studio's preview also plays that copy when no proxy is ready. A video exported with its subtitles burned in gets these copies too; before, its ProRes footage came out black.

- Right-click a tab for its menu: rename it, show its project's folder, close it, close the other tabs or the tabs to its right. Renaming a tab now shows the selected words clearly. The chat's agent menu has a settings button at its top right that opens Settings → Agents.

- Keep the app running when its window is closed on macOS, so the Dock can reopen it without losing tabs or stopping agents. Command-W closes the window when no project tab is open on macOS. Explicit Quit exits even while Studio is starting or after startup fails; Windows and Linux keep their existing Close Tab behavior.

- Zooming and scrolling the timeline of a big film stay smooth. Only the tracks near the view have their clips drawn, so a film with hundreds of sounds on dozens of tracks lays out a fraction of them. A pinch or Ctrl+wheel zoom scales what is drawn while you zoom and lays the timeline out once you stop, keeping the moment under the pointer where it is. Scrolling up and down moves the track heads with the tracks without redrawing the timeline.

- Desktop: on Windows, the app reads the PATH from the registry again, so an agent or tool installed while it runs is found without restarting it.

- Desktop: MiniMax Code is one of the agents the chat can connect, its `mcode` program over ACP like the others.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.2.1

## 0.2.0

### Minor Changes

- Saved: your own library, the same in every project. The bookmark button beside Upload switches the media pane to it, and back; it is the same pane, so upload, folders, list and grid, filters, sort, search, rename, move and delete all work there, and anything can go in it: video, pictures, sound, documents, any file. Right-click a clip on the timeline or the picture, or a file of the project, and choose Add to Saved; with several clips selected, save them as one (they come back on tracks of their own, laid out as they were, links kept) or each alone. Drag anything from Saved onto the timeline, or press Enter: a file is imported into the project as one from your computer is, and a saved clip comes back as you saved it, with its place, its look and the changes made in its page, its files copied into the project, so changing it there never changes the saved one. Saved is a folder beside your projects (Movies/Lopes.Film/Saved on a Mac), so you can also add to it from Finder. The media pane no longer has a close button: the assets button beside the chat opens and closes it.

  Template: select a page clip and the inspector shows what its page lets you change, without opening the page: each of its words, each of its pictures (replace one with a picture of the project, one dropped from the media pane, or one from your computer), and the CSS custom properties its stylesheet sets on `:root` (a color with a color picker, a number with its unit, a font with the font picker, words in quotes as text). Each change is kept for that clip only, and one changed can go back to the page's own. A page saved with such properties is marked as a template in Saved.

- Tabs: the desktop window keeps each open project in a tab of its own, in Studio's top bar, side by side, the one in front in the panes' color. `+` (⌘T) opens the projects window, and the project picked opens in a new tab (or comes forward, when it is open already). ⌘W closes a tab, ⇧⌘T opens the last one closed again, ⌘1–9 and ⌃Tab switch. A tab shows when an agent is working in it, when one is waiting for your answer, and an export's progress; agents and exports go on in tabs behind. The tabs come back as you left them; with none open, the window shows your projects. The projects window has two views: your projects, and Examples, where example films play their preview under the pointer and open on a page of their own with their parts, to start a new film from. Skills show their own title and summary in your language (a skill's optional `lopesfilm.json`). An examples index can list each example's `category`, `segments` and a `video` preview; one read from a file has its pictures served by Studio. Studio in a browser keeps its projects window, now with the same two views.

### Patch Changes

- In Lopes.Film an agent keeps its maker's own MCP servers, but the ones you added to it yourself stay off until you turn each on. The switches are in Settings → Agents, under the agent; this covers Claude Code (its claude.ai connectors stay), Codex, OpenCode, Qwen Code, Gemini CLI and Copilot. Your own skills now stay off in Qwen Code and Gemini CLI too, and Copilot and Qwen Code get Lopes.Film's skills. Claude Code's skill filter no longer waits for a first session to learn its skills.

- `lopesfilm get asr` now keeps the transcript beside any recording in the project, not only those under `assets/`. A file at the top of the project, or a reference video in `references/`, gets its WebVTT too. Before, none was kept and the answer wrongly said the service does not time words. In Studio, making subtitles now works for a clip whose file is outside `assets/`: before, it was transcribed on every try and nothing was kept. Files and folders starting with a dot (`.git`) belong to the tools, so a recording there is refused before anything is sent.

- Studio: a click on the picture takes what is under a full-frame overlay. When the clip on top has nothing there but a layer filling its page (a letterbox, a vignette, grain laid over the film), the click, the hover outline and a double-click to type go to the title or picture under it in the clip below. Before, the overlay's clip was taken and nothing under it could be picked in the picture.

- Desktop: when Codex is installed more than once, as a command installed long ago and the copy inside the Codex or ChatGPT app (or a Microsoft Store app), the newer one is used: the models Codex offers depend on its version, so an old copy showed only a few. On Windows, a reason Codex could not start is readable instead of `������` on a system in Chinese or another non-English language.

- Desktop: when Codex is found but can't start, the chat's model menu now says why, in Codex's own words, instead of only "Couldn't start it to read its settings". A Codex older than the chat needs says to update it. Settings → Agents no longer shows Codex as connected when it can't read its own config file, and names the setting it could not read.

- Desktop: a file added to the message you are writing opens to look at, as one in a sent message does: click a video to play it, a picture to see it large, a text to read it.

- Desktop: the files added to the message you are writing show in whole rows, up to three at once, so a message's twelve files are all in view. Before, the second row was cut in half and had to be scrolled to.

- Studio's preview no longer flashes at a cut. A page coming on used to show before its frame was drawn, so for a moment it showed how it looked before: its first state, or the frame it drew the last time it was on. Now it shows once that frame is drawn, and the picture before it stays until then. Exports were never affected.

- The Examples and the skills show at once. Lopes.Film comes with a copy of the examples index and its posters, and keeps the last index it read, so the Examples tab no longer waits on GitHub (a slow or blocked connection showed nothing); the newest index is read in the background as Studio starts. A gallery opened again shows what it read before while it asks again, skill covers and example posters stay in the browser's cache, and the app reads what the composer's skills need as it starts.

- Studio: words typed into a line in the picture show in the inspector as they are typed. Its text box and the layer's name follow each key, and go back to the old words when the edit is given up with Esc. Before, the inspector kept the old words until Enter.

- Desktop: Your own key works again. The 0.1.7 installer carried newer versions of the agent's packages than the ones tested, one of which no longer fit, so every message ended with "ACP connection closed". The installer now carries exactly the versions in the lockfile, and its build stops if any differ.

- Settings → Agents: an agent that is connected shows Disconnect alone. Locate… is offered when it is disconnected (beside Connect) or not found.

- Studio: a theme change reaches everything at once. The audio meters beside the timeline and the clips' waveforms are drawn again in the new theme's colors (before, they kept the other theme's, such as dark meter bars in the light theme, until the film played), and every other open page of Studio, such as another tab of the app, takes the theme too.

- Your own key's agent gets a shorter system prompt with no conflicting instructions. It was told both that it already had the manual and that it should print it, and both to open Studio and never to open it. Rules it got two or three times are now said once. Its own part is a third shorter, and the manual is unchanged.

- Desktop: Your own key is an agent with models of your own, each set up on its own: the name the chat shows, the API format and address of its service, its own key, the model asked for there, and the reasoning efforts it takes. The chat's model menu switches between them, from one service to another, as it does for the other agents. A model on an address already set up can take that model's key. Models set up before become one each, on the service and key they had.

- Settings: Models is now Services (which service makes each kind of media), and your own services moved there as Custom services. One is set up with its name, address, key and a description of what it does and how it is called (or where its API docs are): where the key goes is no longer asked, since your agent puts it where the service's docs say.

- Settings say what is there now: Custom services take as many services as you like, and say you can also tell your agent about a service in the chat (one with a key is better set up there, so the key stays out of the conversation). The note pointing to the old "Your own services" is gone, Agents describes your own key as models you set up, Providers says the choice of each kind of media is under Services, and the sign-in wait no longer names Terminal (Windows opens PowerShell).

- Skills: ways of making a kind of film, each a folder with a SKILL.md and the files it brings. `lopesfilm skills` lists the skills a film can be made with: the project's own (in its `skills/` folder), yours (in `~/Movies/Lopes.Film/Skills`), and the official ones. `lopesfilm skill <name>` prints one for the agent to follow. `lopesfilm skill add <GitHub address or folder>` adds a skill to yours and lists any scripts it brings. The manual tells agents about them. Studio no longer lists pages inside a project's `skills/` folder.

- In the chat, a skill can be named in a message: type `/`, or pick one in the Community; it goes in as a pill and the agent gets the skill's instructions with the message. The composer's Community button opens over your film on the skills (official, yours, this project's), with the examples beside them: point the agent at an example, or a part of one (a segment, or a stretch dragged on its strip), and it reads how that film is made; or start a new film from it, in a tab of its own. Add a skill there from a GitHub link or a folder, or make one with the agent. In Lopes.Film an agent keeps its maker's own skills and gets Lopes.Film's, but the skills you installed in it yourself stay off until you turn each on in Settings → Agents. This works for Claude Code, Codex, OpenCode and your own key's agent; agents that can't be told say they use all of yours. The context ring is gone: when a conversation is nearly full, a line above the composer offers a new one.

- Desktop on Windows: skills work. The app loaded its skills module by a Windows path, which Node refuses, so the Skills button and gallery could not read skills and agents started without Lopes.Film's.

- Your own skills are kept in `~/Movies/Lopes.Film/Skills` (beside Projects and Exports, backed up with them); skills kept in `~/.lopesfilm/skills` move there on their own. A skill replaced or removed goes to the trash, never deleted, and `lopesfilm skill remove <name>` moves one there. Adding from a link or a folder shows what came first: each skill, its size, the scripts it brings and any of yours it would replace, then Add or Cancel. The switches for an agent's own skills are in Settings → Agents, beside its MCP servers. Lopes.Film's own skill for terminal agents is no longer shown in the app.

- Studio: a project with thousands of files plays smoothly as soon as it opens. While its files' lengths and sizes were read, each answer laid out the media pane again (tens of ms with that many files), so the picture stalled again and again for the first minutes. The answers now come in a few times a second, and the pane works out its folders in one pass.

- Desktop: stopping the agent while a command it ran was still going no longer starts a turn of its own a moment later, "A background task finished; the agent went on", that Stop could not end. The rest of a command from a turn that already ended (its last output, its exit) now stays out of the chat. Stop ends a turn the agent started by itself at once. Such a turn that ends with nothing in it leaves no line behind, including ones already saved.

- Choose where new projects go. Settings → General → Storage shows the folder, with the free space on its disk, and lets you change it (or go back to the default), for example to keep large projects off a full system disk. Exports go where you pick when exporting, as before. New projects, including ones fetched with `lopesfilm open`, go to the folder you choose; projects made before stay where they are and still open from the list. On Windows, the installer now asks where to install the app.

- Studio: a short clip's thumbnails fill it. Each picture in a clip's row was squeezed to the clip's width while the pictures kept their places, so the clip's color showed between them and the row looked broken.

- A turn's log (Settings → Developer) now shows everything the agent and its model got. A new "Sent to the agent" tab shows how the app started the agent, every word it adds to the agent's own instructions, and each message exactly as the agent got it, with its pictures. Model requests are no longer only your own key's: for Claude Code, Codex and Kimi they are read from each agent's own record. Each request shows its full system prompt, its tools, every message (including what the agent added by itself: project instructions, environment, skill lists, reminders), the answer and its tokens. Subagents' requests are included. Turns from before this change show their requests too, as long as the agent's record is still there.

- A turn's log (Settings → Developer) now shows model requests for Gemini CLI, GitHub Copilot, Qwen Code, CodeBuddy and OpenCode too: each request's system prompt, tools, every message (including what the agent added by itself), the answer and its tokens. With Developer mode on, Gemini CLI, Qwen Code, CodeBuddy and OpenCode are started with their own local logging switch, written into a folder of the app's and kept for a week. The app leaves any telemetry you set yourself as it is. CodeBuddy is logged only when its own telemetry is off (`DISABLE_TELEMETRY=1`), since otherwise its traces would name each logged file. Copilot's requests are rebuilt from its own record, which has no tool definitions. Where a log lacks something, the viewer says so, and it explains a turn that has no requests (Cursor makes its prompt on its servers).

- A turn's log shows how the session's skills and MCP servers were set: Lopes.Film's skills, your own skills and servers kept off, and the ones you let in. A thought the agent did not keep in its record now says so, instead of showing 0 characters.

- Studio run with npm updates itself: when a newer Lopes.Film is out, Update appears in the top bar (and in Settings → About), and a click runs the newest in the background; Studio starts again on it and the page comes back on the new version. `lopesfilm update` does the same from a terminal, or for an agent asked to update Lopes.Film. The desktop app's Studio still updates with the app.

- What's new: 0.1.7's notes, missing when it shipped, so Settings → About and Developer show them, and an update from 0.1.6 shows them once. Every version now has its notes before it can be released.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.2.0

## 0.1.7

### Patch Changes

- Desktop: an agent's own notices show apart from its reply. A Codex warning such as "Falling back from WebSockets to HTTPS transport" is now a quiet line of its own instead of words in the middle of the answer, as are notes like "Context compacted".

- Studio: a title picked on the picture can be restyled together with every title like it. The inspector's "All like it" sends its color, size, font and the rest to each text of the same tag and classes in every page of the film (its words and place stay its own), in one change and one undo.

- Your own key: each model has the reasoning efforts you give it. In Settings → Agents → Your own key, models are a list: add one by name, tick the efforts it takes (Auto, Off, Minimal, Low, Medium, High, Extra high, Max) and choose the one it starts on. The chat's model menu then offers those efforts for that model, as it does for Claude Code and Codex. Auto sends no reasoning setting and lets the service decide; a new model offers Auto alone, so nothing changes until you choose.

- Desktop: keys and clicks in the chat stay in the chat. A click anywhere in it, not only in the message box, keeps the keyboard there: Space no longer plays the film, and Delete, ⌘A or ⌘Z no longer act on Studio. Clicking into the chat keeps what is selected in Studio, so the message can point at it. Typing while a media file is previewed no longer plays it or loses the spaces.

- Desktop: the caret moves freely around references in the message box. The arrow keys step over a reference in one press instead of stopping on it, where typing did nothing. A click between two references puts the caret there, and a click on one goes where it points with the caret left where it was, no longer thrown to the start of the message. References have a little more room around them.

- Desktop: Claude Code's model menu shows its four current models, as Claude Code's own picker does (the one in use stays too, if it is an older one). With Claude Code both installed on its own and in the Claude app, the later of the two is used, so an install that was never updated no longer brings old model names.

- Desktop: Claude Code runs on your Claude subscription only. An `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN` or `ANTHROPIC_BASE_URL` in your shell is no longer given to it, so a stale key or gateway can no longer make it look connected and fail every message (a gateway of your own goes in Settings → Agents → Own key). Signing in uses the way Claude Code's adapter offers it (ACP terminal sign-in). Claude Code is connected when you connect it; Codex still is from the start. On Windows, signing in opens a PowerShell window that runs a script, so an install path with a space in it no longer breaks it.

- Studio: while a title is typed in, a click on its words puts the caret there, and a drag selects some of them. Something the page draws over the words unseen (a number still to come in, a grain) or a clip on top took that click, and the edit ended instead. A click anywhere else still keeps the edit.

- On Windows, a Codex installed by npm is found as its own program: the folder it is in had changed, and what was used instead — the package's Node script — cannot be started the way the chat starts Codex.

- Desktop on Windows: the Codex app from the Microsoft Store is no longer taken for the Codex CLI. Its own `Codex.exe` is the app's window, so Codex showed as ready, the model menu could not start it, and each Retry opened the app. Only a console program found there is used now: with no CLI installed, Codex shows as not installed, with where to get it. When the model menu cannot start an agent, the reason is written to the app's log.

- Studio: a double-click on a title types in it even right after a click somewhere else. That click no longer counted as the double-click's first one, so the double-click was aimed at where it had been and nothing was typed in.

- Studio: an empty timeline shows one wide drop band across the tracks, with the hint at its start.

- Studio: clicking from one layer to another in the picture goes straight from one to the next in the inspector, without showing the film's settings in between. A click on nothing still shows them.

- Studio: several layers selected on the picture have handles on their box: the corners scale them together, the sides stretch them, and past a corner they turn about the box's middle (Shift: in steps of 15°). Each layer keeps its place in the group as it scales or turns, and the change is one step to undo.

- Studio: the timeline shows which track is the main track by its look, not by a name. The lowest picture track is drawn a little taller, on a band of its own shade, with the magnet by its badge (hover the head for "Main track"), so it is clear where clips close up when the magnet is on and nothing reads like a track name to rename or delete.

- Studio: markers are simpler. Add one with the marker button left of split, with M, or by right-clicking the ruler. Markers sit on their own row under the ruler (under the subtitle row when it shows), each a small tab pointing down at its moment with its name beside it. Hover one for its time and a dashed line through the whole timeline; drag it to move it, snapping to clip edges and the playhead with that line shown; click it to go there and open its card (name, color, delete). A click or drag on the row between markers moves the playhead, as in the tracks' empty space. M on a marker that is already there opens its card ready to name it. The old markers list in the toolbar is gone, and a name typed in the card is kept when the card closes.

- Studio: a clip dropped on the timeline of a film just made is saved at once. The timeline's thumbnails, clip posters, the media pane's covers and waveforms now take turns (web pages one at a time, as the server draws them), so they no longer hold every connection while an edit or an import waits; a film's thumbnails also come sooner.

- Studio: the inspector's menus show a choice on the picture before it is picked, as the font menu does. The font size presets, the weight, the blend mode and the stroke position are shown while hovered or reached with the arrow keys, the selection box following; a click keeps one, leaving the menu takes it back. The arrow keys in a menu (or any inspector field) no longer nudge the layer in hand as well.

- Studio: clips selected together and dragged along their track go where they are let go. Dragged further than the gap to the next selected clip, the one in hand counted that clip as one it landed on, went into insert, and the clips jumped back after the clip before them. With the main track magnet on, clips moved or ⌥-copied together by one that is not the first now go in at the insert point by the first of them, instead of cutting the clip before it.

- Your own services: in Settings → Providers, add any service you run or use (your own voice, a transcription server on this computer, an API that isn't listed) with its address, its key if it takes one, and what it does. Your agent reaches it with `lopesfilm get call`: Studio adds the key (it never reaches the agent or the chat), and whatever the service answers comes back as it is, text and JSON for the agent to read, files saved under `assets/<service>/`.

- Desktop: a reference no longer shows a locate icon on hover, since clicking it is what goes there. Its card now says so: "Click to jump to this reference".

- Studio: a clip's inspector has a Replace button: another file of the project in its place, or one picked from your computer (also in the clip's menu, under Replace with…). The media pane lists files in the order they were added, the newest last, and selects what you just imported. In the viewer, a click in the dark around the picture no longer pauses the film: it stops only once a selection box is pulled open there.

- Studio: restyling a layer no longer moves the others. A page often lines words up in a row (a number and the words beside it); a wider or larger font for the number pushed the words along. Now the layer takes its new size (its selection box grows with a larger font) while margins give the page back the room it gained, written with its style, so the words beside it, under it or lined up with its baseline stay where they are, while the menu previews a font too and when its line height changes. A width or height you set yourself still moves what is around it.

- Desktop: the ruler points at time for the chat. A click on it puts that moment in the message, a drag that span: the moment under the pointer is drawn as a line with a tag of its time and the chat's mark, a drag as its span; the playhead stays where it is (its knob drags it, a click in the tracks' empty space moves it). A clip or a subtitle line referred to the chat no longer shows its time on its pill (it is on its card): a pill shows time only when it is time.

- The Lopes.Film on the web (`npx lopesfilm`) and the app share their projects list, keys and preferences on this computer. When their versions differ, one no longer drops what only the other knows (a newer version's settings) as it saves.

- Studio: pressing a subtitle on the picture, or its line on the timeline's subtitle row, opens the subtitle style (font, size, color, outline, box) in the inspector, as pressing a layer opens its own.

- Studio: a title restyled keeps a box that hugs its words. A heading as wide as the card it sits in kept that width, so a smaller size left its selection box far wider than its words; and the room kept for the words beside it after one change stayed for the next and stretched it further. Now each change works out that room again, and a preview taken back shows exactly what is kept.

- Studio: a page clip's pictures on the timeline show the changes made inside it. A layer moved, restyled or retyped on the picture was not in them, since they were drawn from the page's file alone; now they are drawn with the clip's changes, and drawn again after each one.

- Studio: a title written with its subtitle inside it (`<div>Title<div>subtitle</div></div>`) can be picked in the picture, and only its own words are picked. Its box hugs its words and the inspector shows them; a double-click types them in place while the subtitle stays shown. Moved, scaled, turned or restyled, the title leaves its subtitle where it was and as it looked: the subtitle's own override that keeps it there is written with the title's edit, one undo. The subtitle is still a layer of its own.

- Studio: undoing a delete that emptied a whole track puts that track back as it was. Before, every clip of it came back on a new track of its own, so the timeline looked scrambled; tracks emptied together come back in their order too.

- A voice-over made again under the same name (by a service that doesn't time its words, or one of your own services) no longer keeps the last take's subtitles: they go to the trash, so subtitles are never timed by another take, and your agent is told the new take has none yet.

- Desktop on Windows: no more command windows flashing up. Checking the agents, reading Codex's plan, talking to Claude Code or Codex and checking ffmpeg ran console programs that each opened a window, and Settings → Agents, which looks again whenever the window gets focus, kept opening them one after another. They now run hidden; only the sign-in window shows.

- Studio: new words for a title leave the others where they are, as a restyle does. Typed in place or in the inspector, longer or shorter words pushed what sits beside or under them; now the title's box takes the words (hugging them) and keeps its place in the page, as each key is typed too.

- Studio: a click on a title takes the title, though a line of a drawing behind it runs nearby. A line was found by the box around it, so a diagonal line in the background took clicks meant for the words beside it, and a double-click there typed nothing.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.1.7

## 0.1.6

### Patch Changes

- Settings → About in the desktop app shows the version and its update without going to the menu: it looks for one on opening (unless it looked a few minutes ago), shows "Up to date" with when it last checked, or the new version downloading with its progress, then "Restart to update" once it is ready (it installs at the next quit too). A failed check says why, with Try again. A build run from source says it doesn't update itself. The menu's Check for Updates… is still there.

- Desktop: when a background task of the agent's own ends after its turn (a command Claude Code ran in the background, a subagent) and it takes it up by itself, the chat shows that work as a turn of its own, under "A background task finished; the agent went on", with its log; before, it was lost. It ends with the agent's result, and as soon as you write. A ring beside the composer's tools shows how full the agent's context is in the conversation, with the numbers on hover. The `/` menu has the agent's commands from the start (they were there only after a first message), keeps them between launches, finds them by name, and shows each name whole.

- Desktop: the agent's own commands in the chat, as in its own: type `/` at the start of a message for the list Claude Code or Codex gives (their built-in commands and your own skills and custom commands), with what each does; it goes to the agent as typed.

- Desktop: each conversation in the chat is its own session of the agent's, and it goes on where it stopped after a restart, a reload, or switching conversations: the chat keeps the agent's own session id and resumes it, as `claude --resume` or `codex resume` would. A new conversation starts a new session (it carried the last one's context before). A session left idle for 20 minutes closes, and its next message resumes it. A picture attached to a message is sent to the agent beside the text, as one pasted in its own chat is, besides being put in the project. The message goes as written (the first one no longer starts with a line about the language), so a slash command typed first works.

- Desktop: the chat's agents are told to use the app's own `lopesfilm` command, not `npx lopesfilm` (which an installed Lopes.Film skill says), so they work on the Studio in the window at its version; and only not to open Studio in a browser, rather than never to open a browser.

- Desktop: the model menu has the models the agent offers now. It asks each agent for its options once a launch (what it had from before shows meanwhile), so an updated Claude Code's models replace the ones an earlier version had; and a pick it no longer offers is dropped for the agent's own default.

- Desktop: write to Claude Code or Codex while it works, as in its own chat. The composer's button turns from Stop to Send once something is written, and the message goes into the running turn (the agent reads it at its next step); it shows as a message of its own, with what the agent does from then on under it. An agent that cannot take a message mid-turn gets it as soon as the turn ends, as before. Esc still stops.

- Desktop: less work around a running agent. Studio no longer redraws the film when the agent writes a file no page loads (its notes, scripts, logs). The chat around a turn no longer re-renders for every word the agent streams. A model menu whose agent did not answer is asked again only when the menu opens or on Retry, not on every render (each try was a whole session of the agent's). A turn's log open while it runs is read again only once it has grown.

- Settings → Agents shows whose account each of your agents uses (organization, email and plan for Claude Code; the ChatGPT account for Codex). The agents use the account signed in on your computer: to use another, switch accounts in the agent itself, then disconnect and connect it again in Lopes.Film.

- Desktop: Claude Code and Codex in the chat run as they do in your terminal. They get everything your shell sets (an API key or a gateway such as ANTHROPIC_BASE_URL, an MCP server's token, your certificates, your ssh agent), where before they got only its PATH. Their model and reasoning effort are your own config's until you pick another in the menu (the chat no longer sets High). Codex keeps your own developer_instructions, with Lopes.Film's after them. Your ffmpeg and Playwright browsers come first for the commands they run; the app's ffmpeg and browser go only to the `lopesfilm` command (and ffmpeg last on the PATH, for a computer that has none). Electron's ELECTRON_RUN_AS_NODE no longer reaches their commands. A session starts without waiting on your shell to be read again.

- Desktop: Codex, Claude Code and the other agents are found on Windows where they were missed. The PATH is read as Windows has it now, so an agent installed after signing in to Windows is found without signing out; the folders of pnpm, Volta, nvm-windows, Yarn, Bun, Scoop, Chocolatey and winget are searched, with npm's own global folder; and the shims npm, pnpm and Yarn write are read correctly (npm's current shim was taken for its node.exe). A shim that cannot be read is started through cmd.exe. On a Mac too, the login shell's PATH is read again while the app runs, so an agent installed meanwhile is found without restarting the app.
  Settings → Agents: an agent not found has Locate…, which opens the file dialog; the program chosen is tried (it has to answer `--version`) and used from then on, until Find it automatically. "Why isn't it found?" says what to do (installed only in WSL, files that cannot start, nothing found) and copies a report of every folder searched, to send with an issue.

- Desktop: the model menu has no Mode: every agent works with full access, and a plan mode picked there before is no longer applied.

- Settings → Agents shows what is left of Codex's plan without opening it: each window (five hours, this week) with a bar of how much is used and when it resets, as Codex itself says, and its account's email and plan. Claude Code's is not shown: its own report said 0% of a Team account the Claude app showed half used.

- In the chat's agent menu, an agent that is not connected or signed out says "Set up" and opens Settings → Agents, where connecting and signing in are, instead of trying to connect from the menu.

- The chat opens with room above the first message, and messages scrolled up fade softly under the conversation's bar instead of meeting a hard edge.

- Desktop: a conversation's messages are kept as the agent works, not only once its turn ends. Quitting the app, a crash or a restart in the middle of a turn no longer loses it: it comes back as it was, marked Interrupted, and the next message goes on from there (the agent resumes its own session, so it still has everything it did). Turns lost this way before (their logs were kept) come back when their project opens.

- Studio: the Desktop dialog is laid out again, with the app's window and the agents it works with beside eight clear points (two-way chat with the editor, live changes, media dropped in, any agent, faster preview and export, no terminal or dependencies, updates, kept chats) and the download. A layer selected on the picture lets go when the timeline is pressed or the playhead leaves its clip, and the picture no longer gets a ring of its own while something is selected. The bar over a selection shows at once, without rising. The subtitle row's menu can hide it, and says where it comes back. The export's "Save to" is one button with the folder's name; in the desktop app it opens the system's folder dialog instead of a typed path. A track's name shows under its badge, so the track heads keep their width. The examples follow the Projects view (cards or rows). A media folder just named stays in place until the listing has it, and a click on empty space in the media pane lets go of what is selected. The Desktop dialog's download sits bottom right beside the version, and its agents' names show on hover. Settings → Models shows a choice only while its provider is connected. Files dragged from the computer onto a media folder go into that folder. A page previewed in the media pane starts at 0 when another is picked. The projects' sort by name says so, a folder's name sits in the Projects title (its projects start where the list does), folders in the list view show their covers, and removing a project whose folder is gone says that nothing of it is left on disk. Projects folders can hold folders, with the trail to them in the title. The media pane can show a list as well as a grid, says why a web page cannot go into a folder, and no longer picks a file when a drag starts. The export's "Save to" opens the system's folder dialog in a browser too (Studio opens it on this computer), exports go to the Desktop by default, and the frame rate is picked from an editor's list (10 to 60 fps, 23.976, 29.97, 59.94, and 120). `pnpm dev` refuses to start a second time for the same checkout. Studio works inside another app's frame (an agent's preview pane): its sign-in has a partitioned twin a frame keeps, and the film's pages no longer refuse to be framed there. A clip dragged onto another clip of its own track goes in between them, as in an editor's main track, instead of cutting it (⌥ still overwrites). A transcript that runs past the end of its file (made from another version of it, such as one sped up in place) is listed to be made again, so its subtitles no longer drift and lose their end. A browser that opens Studio's address without its key is told so, and which address lets it in, instead of a page that seems to reconnect forever. The manual tells agents to change a clip's speed only with `speed`, so its subtitles stay with it. A media file opens playing from its start, with one full-screen button in its bar. Ratios add 3:4, 3:2, 2:3, 2.39:1, 1.85:1 and 2:1 and any ratio typed from 1:4 to 4:1. The project's frame rate is picked from the same list as the export's (23.976 to 60, 48 and 120), in Studio's own menu. Web pages can be moved into folders like any media: their links (and those of every page pointing at what moved) are written again; paths a page makes while it runs are named before the move. The viewer's ratio button and the inspector change the film's canvas itself, at any time: the usual shapes (and Fit to the first picture, and any typed size), the canvas's short side kept, and the film scaled into it whole, centered, in one undoable step; the inspector gives the words that ask the agent to lay the film out again. A delivery frame (bars or a crop) is now the export's alone. The export dialog's destinations scroll, so its note is never cut. A web page that sets no size of its own keeps the size it was laid out at when the canvas changes shape (film.html's new `size` on a page clip, which Studio writes), so it is scaled into place like a video instead of being laid out again smaller.

- Desktop: opening or closing a step list in a reply no longer shows "Jump to latest" when nothing is below the view. The button shows only once content actually goes below, and if the view is still at the bottom it keeps following the reply.

- Desktop: the line under a reply (copy, the agent and its model, and in developer mode Log) also shows while the turn runs, on hover under its status. Its Log is the turn so far and keeps reading as it goes, the newest model request first, until the turn ends; it stays open as the turn finishes. Settings: Developer moves under Help, and the foot of the list links to the code on GitHub, the examples and the website.

- Desktop: under each reply, the files the turn added, deleted or changed, as a coding agent's app lists them: a row each with its lines added and removed, and on a click its changed lines. The first four show, the rest open from "N more files". Settings → Developer turns it off. It replaces the "Changed N clips" line developer mode showed.

- After an update, Lopes.Film says what is new, once: a few lines in your language, grouped as new, improved and fixed, with a link to the full changelog. A new install shows nothing. Settings → About shows this version's notes again, and Settings → Developer previews the next release's.

- Updated dependencies [, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ]:
  - lopesfilm@0.1.6

## 0.1.5

### Patch Changes

- Desktop: a new version, once downloaded, is offered in the top bar beside the projects button (Restart to update) instead of in the chat, where a closed chat hid it. A restart that has to wait (an agent working, an export running) says why beside it.

- Desktop: your own key can name several models (Settings → Agents, separated by commas), each checked for reading pictures; the chat's menu switches between them. The menu no longer stays on "Loading" for an agent with nothing to choose.

- Desktop: the installer comes with ffmpeg and the headless browser Studio draws pages in, so the first start downloads nothing (on a slow or blocked connection it used to fail there). A build without them downloads ffmpeg as before, now stopped and tried again when the download stalls.

- Updated dependencies [, , , , , , , ]:
  - lopesfilm@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies [f486188]
  - lopesfilm@0.1.4

## 0.1.3

See the release notes of [lopesfilm 0.1.3](../../packages/lopesfilm/CHANGELOG.md): the app and the CLI share their version.
