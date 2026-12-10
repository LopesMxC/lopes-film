import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chooseProvider, listProviders, shownChoices } from './index.mjs';
/* Claude Code on this machine must not count as a connected web search (providers/claudecode.mjs) */
process.env.LOPESFILM_CLAUDE_CLI = '';
process.env.LOPESFILM_SEARCH_BROWSER = '';

/* Lopes.Film's service is asked what it offers: nowhere here (a port that refuses at once) */
process.env.LOPESFILM_API_URL ??= 'http://127.0.0.1:9';

before(() => {
  /* this machine's own keys must not decide these */
  process.env.LOPESFILM_HOME = mkdtempSync(join(tmpdir(), 'of-routing-'));
  for (const name of ['ELEVENLABS_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY', 'FAL_KEY', 'PEXELS_API_KEY', 'PIXABAY_API_KEY', 'BRAVE_API_KEY', 'TAVILY_API_KEY', 'GROQ_API_KEY', 'AZURE_SPEECH_KEY', 'DOUBAO_ASR_API_KEY', 'MIMO_API_KEY', 'KEENABLE_API_KEY']) delete process.env[name];
});

const settings = (keys = {}, use = {}) => ({ keys, use, model: {} });
const id = async (promise) => (await promise)?.id ?? null;

test('the own-key providers, then Local services, in the order Settings lists them', () => {
  assert.deepEqual(listProviders().map((p) => p.id), ['elevenlabs', 'inworld', 'cartesia', 'openai', 'google', 'fal', 'openrouter', 'pexels', 'pixabay', 'unsplash', 'coverr', 'openverse', 'wikimedia', 'nasa', 'brave', 'tavily', 'keenable', 'browser', 'claudecode', 'jina', 'searxng', 'wikipedia', 'groq', 'azure', 'doubao', 'mimo', 'jamendo', 'freesound', 'voicestudio', 'supertonic', 'acestep', 'stableaudio', 'localimage', 'localvideo', 'local']);
});

test('each provider paid with a key of its own links its own pricing page; Lopes.Film\'s service and Local services none', () => {
  for (const p of listProviders()) {
    if (p.signIn || p.ready) assert.equal(p.pricingUrl, undefined, p.id);
    else assert.match(p.pricingUrl ?? '', /^https:\/\//, p.id);
  }
});

test('a kind of media nobody chose goes to a service the person connected that makes it; none connected, none', async () => {
  const keys = { openai: 'sk-0123456789', fal: 'fal-0123456789' };
  assert.equal(await id(chooseProvider('tts', { settings: settings(keys) })), 'openai');
  assert.equal(await id(chooseProvider('tts', { settings: settings({}) })), null);
  assert.equal(await id(chooseProvider('video', { settings: settings(keys, { video: 'fal' }) })), 'fal');
});

test('the person\'s choice serves while it can; a key gone serves nothing', async () => {
  const keys = { elevenlabs: 'xi-0123456789', google: 'AIza-0123456789' };
  assert.equal(await id(chooseProvider('tts', { settings: settings(keys, { tts: 'google' }) })), 'google');
  assert.equal(await id(chooseProvider('voice', { settings: settings(keys, { tts: 'google' }) })), 'google');
  assert.equal(await id(chooseProvider('asr', { settings: settings(keys, { asr: 'google' }) })), 'google');
  assert.equal(await id(chooseProvider('tts', { settings: settings({}, { tts: 'google' }) })), null);
});

test('voices always come from the provider that does voice-over, whatever else can list them', async () => {
  const keys = { elevenlabs: 'xi-0123456789', openai: 'sk-0123456789' };
  for (const use of [{ tts: 'openai' }, { tts: 'elevenlabs' }]) {
    assert.equal(await id(chooseProvider('voice', { settings: settings(keys, use) })), await id(chooseProvider('tts', { settings: settings(keys, use) })));
  }
  assert.equal(await id(chooseProvider('voice', { via: 'openai', settings: settings(keys) })), 'openai');
});

test('--via names one: it must exist, do the verb and have a key, or it says why', async () => {
  const keys = { elevenlabs: 'xi-0123456789' };
  assert.equal(await id(chooseProvider('sfx', { via: 'elevenlabs', settings: settings(keys) })), 'elevenlabs');
  await assert.rejects(chooseProvider('sfx', { via: 'acme', settings: settings(keys) }), /no provider "acme"/);
  await assert.rejects(chooseProvider('video', { via: 'elevenlabs', settings: settings(keys) }), /ElevenLabs does not do video/);
  await assert.rejects(chooseProvider('image', { via: 'openai', settings: settings(keys) }), /no OpenAI key.*OPENAI_API_KEY/);
});

test('a keyless provider serves nothing until the person connects it; connected without a key it serves with none', async () => {
  assert.equal(await id(chooseProvider('web-search', { settings: settings({}, { 'web-search': 'keenable' }) })), null);
  await assert.rejects(chooseProvider('web-fetch', { via: 'keenable', settings: settings() }), /Keenable is not connected.*no key needed.*KEENABLE_API_KEY/);
  const connected = settings({ keenable: '' }, { 'web-search': 'keenable' });
  assert.equal(await id(chooseProvider('web-search', { settings: connected })), 'keenable');
  assert.equal(await id(chooseProvider('web-fetch', { settings: connected })), 'keenable');
  assert.equal(await id(chooseProvider('web-search', { via: 'keenable', settings: settings({ keenable: '' }) })), 'keenable');
  /* a key kept as '' connects only a provider that works without one */
  await assert.rejects(chooseProvider('web-search', { via: 'tavily', settings: settings({ tavily: '' }) }), /no Tavily key/);
});

test('a key in the environment counts as much as a kept one', async () => {
  process.env.GOOGLE_API_KEY = 'AIza-env-0123456789';
  try {
    assert.equal(await id(chooseProvider('video', { settings: settings({}, { video: 'google' }) })), 'google');
  } finally {
    delete process.env.GOOGLE_API_KEY;
  }
});

test('Settings shows a choice only while its provider has a key; the choice itself is kept', () => {
  const kept = settings({}, { image: 'openai', sfx: 'elevenlabs' });
  const shown = shownChoices({ ...kept, off: [] });
  assert.equal(shown.use.image, null);
  assert.equal(shown.model.image, null);
  assert.equal(shown.use.sfx, null);
  assert.deepEqual(kept.use, { image: 'openai', sfx: 'elevenlabs' });
  assert.equal(shownChoices({ ...settings({ openai: 'sk-0123456789' }, { image: 'openai' }), off: [] }).use.image, 'openai');
});
