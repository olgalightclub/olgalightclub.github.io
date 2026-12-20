// Contract tests use synthetic tickets and sessions; no payment or paid audio is fetched.
const assert = require('node:assert/strict');
const fs = require('node:fs');
class Audio extends EventTarget {
  constructor() { super(); this.paused = true; this.currentTime = 0; this.src = ''; }
  pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
  play() { this.paused = false; this.dispatchEvent(new Event('playing')); return Promise.resolve(); }
  load() { this.pause(); }
  removeAttribute(key) { if (key === 'src') this.src = ''; }
}
(async () => {
  const code = fs.readFileSync(require('node:path').join(__dirname, '../account/meditation-audio.js'), 'utf8');
  const { ticketAudio, AUDIO_ORIGIN } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  let requests = [], errors = [], response = { url: AUDIO_ORIGIN + '/s/synthetic-test-ticket', expires_in: 600 };
  global.fetch = async (url, options) => { requests.push({ url, options }); return { ok: true, json: async () => response }; };
  const audio = new Audio();
  const p = ticketAudio(audio, { getSession: async () => ({ access_token: 'synthetic-session' }), onError: (e) => errors.push(e) });
  await Promise.all([p.load(), p.load()]);
  assert.equal(requests.length, 1, 'deduplicate ticket requests');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer synthetic-session');
  assert(!requests[0].url.includes('synthetic-session'));
  assert.equal(requests[0].options.cache, 'no-store');
  assert.equal(audio.src, response.url);
  audio.dispatchEvent(new Event('loadedmetadata'));
  audio.currentTime = 183;
  await audio.play();
  await p.load();
  audio.currentTime = 0; // browser resets position after source replacement
  audio.dispatchEvent(new Event('loadedmetadata'));
  assert.equal(audio.currentTime, 183);
  assert.equal(audio.paused, false);
  p.dispose();
  assert.equal(audio.src, '');
  assert.equal(audio.paused, true);
  assert.equal(requests[1].options.signal.aborted, true);

  for (const bad of [
    { url: 'https://example.com/s/wrong-origin', expires_in: 600 },
    { url: AUDIO_ORIGIN + '/full/recording', expires_in: 600 },
    { url: AUDIO_ORIGIN + '/s/ticket?access_token=synthetic', expires_in: 600 },
    { url: AUDIO_ORIGIN + '/s/ticket', expires_in: 3600 },
  ]) {
    response = bad;
    const a = new Audio();
    const q = ticketAudio(a, { getSession: async () => ({ access_token: 'synthetic' }), onError() {} });
    await assert.rejects(q.load(), /invalid_ticket/);
    assert.equal(a.src, ''); q.dispose();
  }
  const denied = new Audio();
  global.fetch = async () => ({ ok: false, status: 403 });
  const q = ticketAudio(denied, { getSession: async () => ({ access_token: 'synthetic' }), onError: (e) => errors.push(e) });
  await assert.rejects(q.load(), /no_access/);
  assert.equal(denied.src, '');
  assert(errors.at(-1).includes('подтвердить доступ'));
  q.dispose();

  let resolve;
  global.fetch = () => new Promise((r) => { resolve = r; });
  const late = new Audio();
  const r = ticketAudio(late, { getSession: async () => ({ access_token: 'synthetic' }), onError() {} });
  const loading = r.load();
  await Promise.resolve();
  r.dispose();
  resolve({ ok: true, json: async () => ({ url: AUDIO_ORIGIN + '/s/late', expires_in: 600 }) });
  await loading;
  assert.equal(late.src, '', 'late response cannot restart playback after logout');
  // Renewal is scheduled one minute before expiry only during playback.
  const nativeTimeout = global.setTimeout, nativeClear = global.clearTimeout;
  let scheduled;
  global.setTimeout = (fn, delay) => (scheduled = { fn, delay });
  global.clearTimeout = () => { scheduled = null; };
  global.fetch = async () => ({ ok: true, json: async () => ({ url: AUDIO_ORIGIN + '/s/renew', expires_in: 600 }) });
  const timed = new Audio();
  const t = ticketAudio(timed, { getSession: async () => ({ access_token: 'synthetic' }), onError() {} });
  await t.load();
  timed.dispatchEvent(new Event('loadedmetadata'));
  assert.equal(scheduled, null);
  await timed.play();
  assert(scheduled.delay >= 539000 && scheduled.delay <= 540000);
  timed.pause(); assert.equal(scheduled, null);
  t.dispose();
  global.setTimeout = nativeTimeout; global.clearTimeout = nativeClear;
  console.log('PASS: ticket contract, deduplication, position, denial, URL restrictions, disposal and late response');
})().catch((e) => { console.error(e); process.exitCode = 1; });
