#!/usr/bin/env node
import { setPriority } from 'node:os';
import { parseArgs } from 'node:util';

const USAGE = `lopesfilm — a film is a function of time: given t, it draws that moment

  lopesfilm open    [folder | url]      start or open a project; Studio shows it to the person
  lopesfilm look    [what] [t | a-b]    check the film and draw it: a contact sheet with its sound and loudness
  lopesfilm measure <what> <video>      numbers from a reference video: cuts, moves and their easing, text size, colours, remake vs reference
  lopesfilm render  [a-b]               the MP4, saved beside film.html
  lopesfilm team    run | status        a part of the work to another Claude account, at the same time (only when the app says there is a team)
  lopesfilm get     [what] [--options]  media: free from Lopes.Film's library (music, sounds, transitions…), else a connected service
  lopesfilm edit    <ops>               edit the film on the timeline: the person's cursor-driven editor makes each operation, live
  lopesfilm canvas  [apply <steps>]     the canvas beside the edit: read it, or lay out notes, files and what to make on it
  lopesfilm skills                      the skills this film can be made with; \`lopesfilm skill <name>\` prints one
  lopesfilm update                      the newest Lopes.Film; Studio starts again on it
  lopesfilm doctor                      what this computer has for Lopes.Film, to paste into an issue

  Run with no arguments for the manual; \`lopesfilm <command> --help\` for one command's options; --version for the version.
  look, render, get and canvas work on the project around the current folder.
  Exit status: 0 done, 1 the film or the command failed (the output says why), 2 not a project or a wrong command.`;

/* one command's help: what it does, what it takes, where its output goes */
const COMMAND_HELP = {
  open: `lopesfilm open [folder | url]

  folder   a new film: a folder named after it (made if missing); or an existing project
           A folder that is not a project yet gets an empty film.html, 1920 × 1080 (its viewport <meta>) with no
           tracks; nothing else is created. Not a code project
           (package.json, Cargo.toml, go.mod, pyproject.toml…): the film gets a folder of its own inside it.
  url      a film on GitHub or GitLab: a repository (https://github.com/owner/repo) or a folder in one
           (…/tree/main/<folder>), copied into the projects library without its git history, then opened
  without  the project around the current folder, else the one opened last, else Studio's projects (where the
           person can start one). The current folder is never made a project: name it (.) for that.

  Starts Lopes.Film Studio if it is not running and prints its address. A Studio page already open, in any browser,
  switches to the project, and nothing more opens; otherwise open the address in your built-in browser, and if no
  page connects within 15 s, Studio opens the person's browser (LOPESFILM_NO_BROWSER=1: never).`,
  skills: `lopesfilm skills

  The skills the project around the current folder can be made with: ways of making a kind of film, each a folder with
  a SKILL.md (its name, what it is for, how to work) and the files it brings. Looked for in the project's skills/,
  then yours (Skills/ beside the projects, ~/Movies/Lopes.Film/Skills on macOS), then the official ones; the first
  holding a name wins.`,
  skill: `lopesfilm skill <name>
lopesfilm skill add <GitHub address | folder>
lopesfilm skill remove <name>

  <name>   print the skill: where its files are, and its SKILL.md whole
  add      add a skill (or a folder of skills) to yours: a folder on this computer, or a repository or a folder in one
           on github.com or gitlab.com, fetched without its git history. One of the same name goes to the trash.
  remove   move one of yours to the trash, where you can take it back

  Yours are kept in Skills/ beside the projects (~/Movies/Lopes.Film/Skills on macOS; LOPESFILM_SKILLS names another).`,
  update: `lopesfilm update

  The newest Lopes.Film from npm, and Studio started again on it once nothing is being exported or made; pages open on
  it come back on the new version. The desktop app's Studio updates with the app, a source checkout with git pull:
  each is said instead.`,
  doctor: `lopesfilm doctor

  Checks what Lopes.Film needs here and prints a report to paste into an issue: Lopes.Film's and Node's versions, the
  system, which agent ran the command, Studio, ffmpeg, the browser films are drawn in and its graphics, the data and
  projects folders, how much the projects' .film folders hold, npm, and the last errors in Studio's log. Paths under
  your home folder read ~; no keys, accounts or projects are in it. Exit status 1 when something needs fixing; the
  report says what.`,
  look: `lopesfilm look [what] [t | a-b]

  what   the project (default), a web page (.html), or a media file (video, image, sound)
  t      one frame at full size, e.g. 4.5
  a-b    a dense sheet of a stretch, e.g. 3-6
         without either: a contact sheet of the whole thing, its sound and loudness, and a check that
         the same t draws the same picture

  Writes PNGs under .film/cache/look/ of the project and prints their paths. A project Studio has not shown yet is
  opened in Studio first, so the person watches it.

  --count <n>     frames in a sheet (6, small; 12 with LOPESFILM_ECONOMY=0): ask for more only to check timing
  --full          watch every frame of the rendered film (what render wrote beside film.html), or of a video
                  given: white flashes, frames unlike those on both sides, still pictures (6 s or more) and
                  black, each with its time
  --loudness=<n>  say how far the mix is from n LUFS and -1 dBTP, the target render --loudness brings it to`,
  edit: `lopesfilm edit <ops>

  Change the film through the editor, the way the person would: <ops> is a JSON list, a .json file, or - to read it.
    {"op":"remove","clip":"<id>"}   {"op":"move","clip":"<id>","at":<seconds>,"track":<n>}
    {"op":"cut","clip":"<id>","at":<film seconds>}   (the clip is divided there)
    {"op":"insert","clip":{"src":"assets/x.mp4"},"at":<seconds>,"track":<n>}   {"op":"props","edits":[{"clip":"<id>","prop":"volume","value":0.5}]}
    {"op":"set","clip":"<id>","field":"…","value":…}   {"op":"track","track":<n>,"field":"muted","value":true}
  With the project open in Studio, its cursor goes to each clip (taking new media from the library) and the editor makes
  the edit; each is one undo step. With no editor showing the project, Studio writes the operations itself. Prefer this
  to rewriting film.html by hand: the person sees the work as it happens.`,
  canvas: `lopesfilm canvas [apply <steps>]

  The project's canvas: a board beside the edit where the person lays out notes, the project's files and nodes that
  make a picture, a clip or a sound, wired into each other. Nothing on it is in the film until it is put on the timeline.

  canvas                 the board as JSON: nodes (id, x, y; a note's text, a file's path, a group's name and color,
                         a making node's make, prompt, model, opts, versions and the one shown, path) and wires
                         (from, to, order: what goes into a node, in that order)
  canvas apply <steps>   steps on it, all taken or none: a JSON list, a .json file, or - to read it
    {"op":"add","kind":"note|file|image|video|sfx|music|tts|cut|group","id":"…", text | path | prompt, via, model,
      preset, opts: {ratio, sec, mode, quality, size, count, voice}, name, color, x, y, w, h, group: "<group id>",
      inputs: ["<id>", …], around: ["<id>", …]}
                         a node; its id names it for later steps. Without x, y it goes right of its inputs (wired into
                         it in that order), else below the rest. A group made around nodes holds them. A cut is
                         the order what is wired into it goes onto the timeline in, when the person sends it there.
    {"op":"set","id":"…", …}   {"op":"remove","id":"…"}   {"op":"wire","from":"…","to":"…"}   {"op":"unwire",…}
    {"op":"version","id":"…","path":"assets/…"}   a file made with \`lopesfilm get\` as a making node's newest version

  A making node is asked its prompt with the notes wired into it first; a tts node speaks it in opts.voice (a voiceId
  from \`lopesfilm get voice\`; none: its service's first voice in the person's language). How a video uses the
  pictures wired in is its opts.mode: text, first (the first picture is its first frame), firstLast (first and last
  frame), refs (references for people and places) or omni (pictures, a voice or a clip). A picture's preset puts
  ready words first: portrait, fullBody, expressions, turnaround16 (a character), storyboard, cameras9, scene,
  product… The person presses Make (a group's Make all makes it in wire order), or you make it with \`lopesfilm get\`
  and add the file as a version. The person sees each change on the board at once.`,
  render: `lopesfilm render [a-b]

  Render the project around the current folder to video.
  The whole film goes to <project>/<folder name>.mp4, beside film.html; a range (a-b) goes to .film/cache/render/.
  A project Studio has not shown yet is opened in Studio first.

  --out <file>    another path; .webm or .mov with --alpha
  --fps <n>       frame rate, including decimals such as 29.97 (30)
  --4k            3840 px wide              --scale <n>     any device pixel ratio
  --blur          motion blur (8 samples)   --samples <n>   --shutter <0..1>
  --alpha         transparent background    --workers <n>   parallel browsers
  --subtitles     burn in a project's subtitles from before caption tracks
  --loudness=<n>  the sound at n LUFS (-70 to -5; -14 for online video), true peaks under -1 dBTP; the
                  picture is not touched. Write it with = so the minus sign is read as the value`,
};

/* `lopesfilm` alone: the manual, the whole of what an agent needs to know. `get` takes any options its verb has,
   so it goes to Studio (studio/client.mjs) before the fixed options below are parsed. */
const RAW = process.argv.slice(2);
/* the command as the agent can type it here: the one that ran it when it says so (LOPESFILM_RUN: the development
   checkout's .dev/bin/lopesfilm), through npx always the newest (npx keeps the first one it fetched for a bare name),
   else `lopesfilm` where it is installed */
const RUN = process.env.LOPESFILM_RUN || (process.env.npm_command === 'exec' ? 'npx -y lopesfilm@latest' : 'lopesfilm');
/**
 * A newer lopesfilm, said once in a line before what the command prints: looked up on npm (at most daily, briefly) when
 * a session starts (the manual, open), else only as learnt before, so look, render and get never wait for it.
 */
const updateNotice = async (network) => {
  const latest = await (await import('../studio/client.mjs')).newerLopesfilm({ network }).catch(() => null);
  if (latest) console.error(`lopesfilm ${latest} is out (this is an older one): \`${RUN} update\` updates it, and Studio with it.`);
};
if (RAW.length === 0) {
  const { readFileSync } = await import('node:fs');
  await updateNotice(true);
  const { asRun } = await import('../src/skills.mjs');
  /* how the person edits, written once in Settings: every agent reads it here, with the manual */
  const notes = await import('../studio/server/prefs.mjs').then((m) => m.readPrefs().editorNotes).catch(() => null);
  console.log(asRun(readFileSync(new URL('../MANUAL.md', import.meta.url), 'utf8'), RUN)
    + (notes ? `\n\n## How this person edits\n\nThey wrote this for every film. Follow it unless their request says otherwise:\n\n${notes}\n` : ''));
  process.exit(0);
}
if (RAW.length === 1 && (RAW[0] === '--version' || RAW[0] === '-v')) {
  const { readFileSync } = await import('node:fs');
  console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
  process.exit(0);
}
if (RAW[0] === 'mcp') {
  /* Lopes.Film as a connector of the Claude app (src/mcp.mjs): stdout is the protocol's alone */
  await (await import('../src/mcp.mjs')).serveMcp();
  await new Promise((done) => process.stdout.write('', done));
  process.exit(0);
}
if (RAW[0] !== 'update') await updateNotice(RAW[0] === 'open');
/**
 * What the person changed in Studio while the agent worked and Studio kept, said once before a command's answer, on
 * stderr (stdout stays the command's own); Studio hears it was said once it is printed.
 */
const keptNotice = async (/** @type {string} */ from = '.') => {
  const note = await (await import('../studio/client.mjs')).keptNote(from).catch(() => null);
  if (!note) return;
  console.error(note.line);
  await note.said();
};
if (RAW[0] === 'team') {
  /* the work shared between Claude Code accounts (src/team.mjs): a part given to the account with the most room left */
  const { teamCommand } = await import('../src/team.mjs');
  const result = await teamCommand(RAW.slice(1), { log: (line) => console.error(line) });
  for (const line of result.lines) console.log(line);
  process.exitCode = result.code;
} else if (RAW[0] === 'get') {
  await keptNotice();
  let result;
  try { result = await (await import('../studio/client.mjs')).getMedia(RAW.slice(1), (line) => console.error(line)); }
  catch (e) { result = { code: 1, lines: [`lopesfilm get: ${e.message}`] }; }
  for (const line of result.lines) console.log(line);
  /* the process ends by itself, as after the other commands: process.exit() here, after the answer is printed,
     aborts Node 24.17 on Windows (`Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)`, exit status 127) */
  process.exitCode = result.code;
} else {
  /* the help speaks the name this was run as: `lopesfilm` or `npx lopesfilm` */
  const named = (text) => text.replace(/^( {2})?lopesfilm(?= )/gm, `$1${RUN}`).replace('`lopesfilm <command>', `\`${RUN} <command>`);
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        count: { type: 'string' }, full: { type: 'boolean' }, out: { type: 'string', short: 'o' }, '4k': { type: 'boolean' }, scale: { type: 'string' },
        blur: { type: 'boolean' }, samples: { type: 'string' }, shutter: { type: 'string' }, alpha: { type: 'boolean' }, subtitles: { type: 'boolean' },
        fps: { type: 'string' }, workers: { type: 'string' }, loudness: { type: 'string' }, help: { type: 'boolean', short: 'h' },
        /* measure */
        at: { type: 'string' }, roi: { type: 'string' }, range: { type: 'string' }, start: { type: 'string' }, end: { type: 'string' }, max: { type: 'string' },
        grid: { type: 'string' }, region: { type: 'string' }, 'ref-region': { type: 'string' }, 'ref-t': { type: 'string' }, t: { type: 'string' },
        size: { type: 'string' }, threshold: { type: 'string' },
      },
    });
  } catch (e) {
    /* an option no command has: say which, and what there is, rather than Node's stack */
    console.error(`${RUN}: ${e.message.replace(/\. To specify a positional argument.*$/s, '')}\n\n${named(USAGE)}`);
    process.exit(2);
  }
  const { values: o, positionals } = parsed;
  const [cmd, ...args] = positionals;
  const HELP = named(USAGE);
  if (o.help && cmd === 'measure') { console.log(named((await import('../src/measure.mjs')).MEASURE_HELP)); process.exit(0); }
  if (o.help && COMMAND_HELP[cmd]) { console.log(named(COMMAND_HELP[cmd])); process.exit(0); }
  if (o.help || !cmd) { console.log(HELP); process.exit(0); }
  const num = (v) => (v == null ? undefined : Number(v));
  const opts = { ...o, loudness: num(o.loudness), count: num(o.count), scale: num(o.scale), samples: num(o.samples), shutter: num(o.shutter), fps: num(o.fps), workers: num(o.workers) };
  /* a number option out of its range is a wrong command (2), said before anything starts */
  const RANGES = { count: [1, 200, true], fps: [1, 240, false], scale: [0.1, 8, false], samples: [1, 64, true], shutter: [0, 1, false], workers: [1, 64, true], loudness: [-70, -5, false] };
  for (const [name, [lo, hi, whole]] of Object.entries(RANGES)) {
    const v = opts[name];
    if (v === undefined || (Number.isFinite(v) && v >= lo && v <= hi && (!whole || Number.isInteger(v)))) continue;
    console.error(`${RUN} ${cmd ?? ''}: --${name} is ${whole ? 'a whole number' : 'a number'} from ${lo} to ${hi}, not ${o[name]}`.replace(' :', ':'));
    process.exit(2);
  }
  const commands = {
    open: () => open(args[0] ?? null),
    look: () => import('../src/look.mjs').then((m) => m.look(args, opts)),
    measure: () => import('../src/measure.mjs').then((m) => m.measure(args, opts)),
    /* below the person's own apps, with every browser and encoder it starts: a render takes the computer whole only
       while nothing else wants it */
    render: () => {
      try { setPriority(10); } catch { /* not allowed here: as it is */ }
      /* a film whose video this browser never showed is drawn once more, in browsers that show video another way */
      return import('../src/render.mjs').then((m) => m.render(args, opts).catch(async (e) => {
        if (!(e instanceof (await import('../src/host.mjs')).VideoNotShown)) throw e;
        console.error(`lopesfilm: ${e.message}: drawn again`);
        return m.render(args, opts);
      }));
    },
    canvas: () => import('../studio/client.mjs').then((m) => m.canvasCommand(args, (line) => console.error(line))),
    edit: () => import('../studio/client.mjs').then((m) => m.editCommand(args, (line) => console.error(line))),
    update: () => import('../studio/client.mjs').then((m) => m.updateLopesfilm((line) => console.error(line))),
    skills: () => import('../src/skills-cli.mjs').then((m) => m.skillsCommand(RUN)),
    skill: () => import('../src/skills-cli.mjs').then((m) => m.skillCommand(args, RUN)),
    doctor: () => import('../src/doctor.mjs').then(async (m) => {
      const report = await m.doctor({ run: RUN });
      return { ok: report.ok, lines: [report.text] };
    }),
  };
  /**
   * Show a project in Studio; `.film/opened` marks a project Studio has shown. A folder named is made a project when it is
   * not one; with none, the project around the current folder, else the one opened last: the current folder (a code
   * repository, the home folder) is never made a project unasked.
   * @param {string | null} folder
   */
  async function open(folder) {
    /* a film on GitHub: copied into the library first, then opened as any folder */
    if (folder != null && /^(https?:\/\/|(www\.)?(github|gitlab)\.com\/)/i.test(folder)) {
      const fetched = await fetchFilm(folder);
      if (!fetched.ok) return fetched;
      folder = fetched.path;
    }
    const { openInStudio } = await import('../studio/client.mjs');
    const { existsSync, mkdirSync, statSync, writeFileSync } = await import('node:fs');
    const { dirname, join, resolve } = await import('node:path');
    const fallback = process.env.LOPESFILM_NO_BROWSER ? 0 : 15;
    /* a person at a terminal has no browser of an agent's: theirs opens at once */
    const now = !process.env.LOPESFILM_NO_BROWSER && Boolean(process.stdout.isTTY && process.stdin.isTTY);
    /* a checkout whose editor was never built (npm install builds it): Studio would show only that it is missing */
    if (!existsSync(new URL('../studio/ui/dist/index.html', import.meta.url))) {
      console.error('Studio\'s editor is not built in this checkout: run `npm run build:ui` (npm install does it).');
    }
    /** the project `from` is in (it, or a folder above it), if any */
    const around = (from) => { for (let up = from; up !== dirname(up); up = dirname(up)) if (existsSync(join(up, 'film.html'))) return up; return null; };
    let asked = folder == null ? around(process.cwd()) : resolve(folder);
    if (asked && existsSync(asked) && !statSync(asked).isDirectory()) return { ok: false, usage: true, lines: [`${RUN} open: ${asked} is a file; a project is a folder`] };
    /* a folder inside a project (scenes/, assets/) is the project around it, as look and render take it */
    if (asked && existsSync(asked) && !existsSync(join(asked, 'film.html'))) asked = around(asked) ?? asked;
    /* the app's agent works in the project its window shows: a take or a folder in it is that project, never a new one */
    const here = process.env.LOPESFILM_NO_BROWSER && process.env.LOPESFILM_STUDIO_PORT ? around(process.cwd()) : null;
    if (here && asked) {
      if (around(asked) !== here) return { ok: false, usage: true, lines: [`${RUN} open: you work in ${here}, which the app already shows; takes and footage are its media (assets/), not new projects. Another film only when the person asks: they open it in the app.`] };
      asked = here;
    }
    /* a code project is not a film: the film gets a folder of its own (a folder of media kept in git is fine) */
    const MANIFESTS = ['package.json', 'Cargo.toml', 'go.mod', 'pyproject.toml', 'requirements.txt', 'Gemfile', 'pom.xml', 'build.gradle', 'composer.json', 'Package.swift'];
    const code = (dir) => MANIFESTS.some((name) => existsSync(join(dir, name)));
    if (asked && existsSync(asked) && !existsSync(join(asked, 'film.html')) && code(asked)) {
      return { ok: false, usage: true, lines: [`${RUN} open: ${asked} is a code project, not a film; give the film a folder of its own: \`${RUN} open <name>\` makes <name>/ here`] };
    }
    try {
      const { project, url, pages, app } = await openInStudio(asked, { fallback, now, say: (line) => console.error(line) });
      if (project) {
        mkdirSync(join(project.path, '.film'), { recursive: true });
        writeFileSync(join(project.path, '.film', 'opened'), '');
      }
      const where = project ? `project  ${project.path}` : `project  none yet: the person starts one in Studio, or \`${RUN} open <folder>\` makes one`;
      /* the app's window shows it: no address, so nothing is opened in a browser */
      if (app) return { ok: true, lines: [where, 'Studio   shown in the app\'s window: open nothing, no browser'] };
      /* an agent opens it in its own browser whatever else shows Studio: a page open elsewhere is not the agent's */
      return { ok: true, lines: [project ? `project  ${project.path}` : `project  none yet: the person starts one in Studio, or \`${RUN} open <folder>\` makes one`, `Studio   ${url}`,
        /* a page in sight switched to it: nothing more opens, nor should be opened */
        pages ? '         already open in a browser, now showing this project: open nothing more'
          : now ? '         opened in your browser'
            : fallback ? `         open this address in your built-in browser now; with none, it opens in the person's browser in ${fallback} s`
              : '         open this address in your built-in browser now, or give it to the person'] };
    } catch (e) { return { ok: false, lines: [`${RUN} open: ${e.message}`] }; }
  }
  /**
   * `lopesfilm open <url>`: the repository or folder fetched into the projects library (studio/server/fetch-repo.mjs),
   * its progress on stderr.
   * @param {string} url
   */
  async function fetchFilm(url) {
    const { FetchError, fetchFilm: fetchInto, parseRepoUrl } = await import('../studio/server/fetch-repo.mjs');
    const { libraryRoot } = await import('../studio/server/projects.mjs');
    let source;
    try { source = parseRepoUrl(url); } catch (e) { return { ok: false, usage: true, lines: [`${RUN} open: ${e.message}`] }; }
    const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    let said = '';
    try {
      const path = await fetchInto(source, {
        library: libraryRoot(),
        onProgress: ({ phase, bytes }) => {
          const line = phase === 'lookup' ? `Looking up ${source.web}…` : phase === 'copy' ? `Fetched ${mb(bytes)}` : null;
          if (line && line !== said) console.error((said = line));
        },
      });
      return { ok: true, path };
    } catch (e) {
      return { ok: false, usage: e instanceof FetchError && ['url', 'host'].includes(e.code), lines: [`${RUN} open: ${e.message}`] };
    }
  }
  if (!commands[cmd]) { console.error(`${RUN}: no command ${cmd}\n\n${HELP}`); process.exit(2); }

  if (cmd === 'look' || cmd === 'render') {
    const { existsSync } = await import('node:fs');
    const { dirname, join, resolve } = await import('node:path');
    /* a project is made by \`open\`: look and render work in one (the one around here, or around what they look at) */
    const around = (from) => { for (let up = resolve(from); up !== dirname(up); up = dirname(up)) if (existsSync(join(up, 'film.html'))) return up; return null; };
    const target = args.find((a) => !/^\d+(\.\d+)?(-\d+(\.\d+)?)?$/.test(a));
    const project = around('.') ?? (target ? around(target) : null);
    if (!project) { console.error(`${RUN} ${cmd}: ${resolve('.')} is not in a project; \`${RUN} open\` makes one and shows it in Studio`); process.exit(2); }
    /* a project Studio has never shown (copied, cloned, forked): show it now, so the person watches from the start */
    if (!existsSync(join(project, '.film', 'opened'))) {
      const shown = await open(project);
      for (const line of shown.lines) console.error(line);
      if (!shown.ok) console.error(`${RUN} ${cmd}: carrying on without Studio`);
    }
    await keptNotice(project);
  }

  /** The first run on a machine has no browser yet: fetch Playwright's Chromium once, then run the command again. */
  async function installChromium() {
    const { createRequire } = await import('node:module');
    const { spawnSync } = await import('node:child_process');
    const { dirname, join } = await import('node:path');
    const cli = join(dirname(createRequire(import.meta.url).resolve('playwright-core/package.json')), 'cli.js');
    console.error(`${RUN}: first run on this machine, downloading the browser films are drawn in (about 100 MB, once)`);
    const r = spawnSync(process.execPath, [cli, 'install', 'chromium-headless-shell'], { stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true });
    if (r.status !== 0) throw new Error('could not download the browser; run `npx playwright-core install chromium-headless-shell` and try again');
  }

  const FFMPEG_HELP = 'macOS: brew install ffmpeg · Debian/Ubuntu: sudo apt install ffmpeg · Windows: winget install ffmpeg';
  const noFfmpeg = async () => {
    const { spawnSync } = await import('node:child_process');
    return ['ffmpeg', 'ffprobe'].some((bin) => spawnSync(bin, ['-version'], { stdio: 'ignore', windowsHide: true }).error);
  };
  if ((cmd === 'look' || cmd === 'render' || cmd === 'measure') && await noFfmpeg()) {
    console.error(`${RUN} ${cmd}: needs ffmpeg and ffprobe on the PATH (${FFMPEG_HELP})`);
    process.exit(2);
  }
  if (cmd === 'open') {
    /* Studio draws pages' pictures in the headless browser: have it before Studio starts, not after its first try */
    const { launch } = await import('../src/host.mjs');
    try { await (await launch()).close(); }
    catch (e) { if (/Executable doesn't exist/.test(e.message)) await installChromium(); }
    if (await noFfmpeg()) console.error(`${RUN} ${cmd}: Studio needs ffmpeg for video pictures, sound waves and exports; install it (${FFMPEG_HELP})`);
  }

  try {
    let result;
    try { result = await commands[cmd](); }
    catch (e) {
      if (!/Executable doesn't exist/.test(e.message)) throw e;
      await installChromium();
      result = await commands[cmd]();
    }
    for (const line of result.lines) console.log(line);
    if (result.ok === false) process.exitCode = result.usage ? 2 : 1;
  } catch (e) {
    console.error(`${RUN} ${cmd}: ${e.message}`);
    const { UsageError } = await import('../src/shared.mjs');
    process.exit(e instanceof UsageError ? 2 : 1);
  }
}
