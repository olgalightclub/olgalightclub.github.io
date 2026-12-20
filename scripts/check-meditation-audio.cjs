// Contract tests use synthetic tickets and sessions; no payment or paid audio is fetched.
const assert = require('node:assert/strict');
const fs = require('node:fs');
class Audio extends EventTarget {
  constructor() { super(); this.paused = true; this.currentTime = 0; this.src = ''; }
  pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
  play() { this.paused = false; this.dispatchEvent(new Event('play')); this.dispatchEvent(new Event('playing')); return Promise.resolve(); }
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
  // After a long pause, seeking or attempting play must renew without
  // waiting for native media errors, while retaining the desired position.
  const nativeNow = Date.now;
  let now = 1700000000000, count = 0, release;
  Date.now = () => now;
  try {
    global.fetch = async () => {
      ++count;
      if (count === 1) return { ok: true, json: async () => ({ url: AUDIO_ORIGIN + '/s/first', expires_in: 600 }) };
      return new Promise(resolve => { release = resolve; });
    };
    const seek = new Audio();
    const x = ticketAudio(seek, { getSession: async () => ({ access_token: 'synthetic' }), onError() {} });
    await x.load();
    seek.dispatchEvent(new Event('loadedmetadata'));
    now += 601000;
    seek.currentTime = 231; seek.dispatchEvent(new Event('seeking')); await Promise.resolve();
    seek.dispatchEvent(new Event('seeking')); // pending is shared
    assert.equal(count, 2);
    seek.currentTime = 0; // the expired source can reset its position
    const pending = x.load();
    release({ ok: true, json: async () => ({ url: AUDIO_ORIGIN + '/s/new', expires_in: 600 }) });
    await pending;
    seek.dispatchEvent(new Event('loadedmetadata'));
    assert.equal(seek.currentTime, 231);
    assert.equal(seek.paused, true, 'seek must not autoplay');
    assert.equal(seek.src, AUDIO_ORIGIN + '/s/new');
    seek.dispatchEvent(new Event('seeking'));
    assert.equal(count, 2, 'fresh seek must not renew');
    now += 601000;
    await seek.play(); await Promise.resolve();
    assert.equal(count, 3, 'play intent must renew before playing');
    const deniedPending = x.load();
    release({ ok: false, status: 403 });
    await assert.rejects(deniedPending, /no_access/);
    assert.equal(seek.src, '');
    seek.dispatchEvent(new Event('error')); seek.dispatchEvent(new Event('seeking'));
    await Promise.resolve();
    assert.equal(count, 3, 'late events after denial must not refetch or restart');
    x.dispose();
    seek.dispatchEvent(new Event('play')); seek.dispatchEvent(new Event('seeking'));
    assert.equal(count, 3, 'disposed listeners cannot refetch');

    global.fetch = async () => { ++count; return { ok: true, json: async () => ({ url: AUDIO_ORIGIN + '/s/short', expires_in: 60 }) }; };
    const short = new Audio(), y = ticketAudio(short, { getSession: async () => ({ access_token: 'synthetic' }), onError() {} });
    await y.load();
    short.dispatchEvent(new Event('loadedmetadata'));
    await short.play();
    assert.equal(count, 4, 'a fresh yet short valid ticket must not immediately renew');
    y.dispose();
  } finally { Date.now = nativeNow; }
  // Proposed 180 s Worker ticket: 28:17 playback requires 14 renewals.
  // Deterministic tool clock; real browser engines are exercised separately.
  const originalSetTimeout = global.setTimeout, originalClearTimeout = global.clearTimeout;
  let clock = 1800000000000, timer180 = null, ticket180 = 0, deny180 = false;
  Date.now = () => clock;
  global.setTimeout = (fn, ms) => (timer180 = { fn, ms });
  global.clearTimeout = () => { timer180 = null; };
  try {
    global.fetch = async () => {
      ++ticket180;
      if (deny180) return { ok: false, status: 403 };
      return { ok: true, json: async () => ({ url: AUDIO_ORIGIN + '/s/ttl180-' + ticket180, expires_in: 180 }) };
    };
    const longAudio = new Audio(), longPlayer = ticketAudio(longAudio, {
      getSession: async () => ({ access_token: 'synthetic' }), onError() {}
    });
    await longPlayer.load();
    longAudio.dispatchEvent(new Event('loadedmetadata'));
    await longAudio.play();
    assert.equal(timer180.ms, 120000);
    for (let n = 1; n <= 14; n++) {
      clock += 120000;
      longAudio.currentTime = n * 120;
      const due = timer180.fn;
      due();
      await longPlayer.load(); // joins the timer's existing request
      assert.equal(ticket180, n + 1);
      longAudio.currentTime = 0; // source load resets native position
      longAudio.dispatchEvent(new Event('loadedmetadata'));
      assert.equal(longAudio.currentTime, n * 120);
      assert.equal(longAudio.paused, false);
      assert.equal(timer180.ms, 120000);
    }
    longAudio.pause();
    assert.equal(timer180, null);
    clock += 181000;
    longAudio.currentTime = 1470;
    longAudio.dispatchEvent(new Event('seeking'));
    await longPlayer.load();
    longAudio.currentTime = 0;
    longAudio.dispatchEvent(new Event('loadedmetadata'));
    assert.equal(ticket180, 16);
    assert.equal(longAudio.currentTime, 1470);
    assert.equal(longAudio.paused, true);
    await longAudio.play();
    assert.equal(timer180.ms, 120000);
    clock += 120000;
    deny180 = true;
    timer180.fn();
    await assert.rejects(longPlayer.load(), /no_access/);
    assert.equal(ticket180, 17);
    assert.equal(longAudio.src, '');
    assert.equal(timer180, null);
    assert.equal(longAudio.paused, true);
    longPlayer.dispose();
    console.log('PASS: 180 s ticket, 14 timed renewals across 28:17, paused seek, 403 renewal cleanup');
  } finally {
    Date.now = nativeNow;
    global.setTimeout = originalSetTimeout;
    global.clearTimeout = originalClearTimeout;
  }
  console.log('PASS: ticket contract, deduplication, position, denial, URL restrictions, disposal, late responses and expired paused seek/play');
})().catch((e) => { console.error(e); process.exitCode = 1; });
