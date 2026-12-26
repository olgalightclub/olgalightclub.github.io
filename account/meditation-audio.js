// Approved products use the shared R2 Worker. Other assets keep their existing route.
export const FIRST_PRACTICE = "780d65b7-23c0-4a03-ac6e-0b6153000d2c";
export const AUDIO_ORIGIN = "https://olga-med-audio.ol-de2.workers.dev";
const SLUG = "proshchenie-i-prinyatie-roditeley";
const PROTECTED_PRODUCTS = Object.freeze({
  [FIRST_PRACTICE]: SLUG,
  "cd78bca8-b8c7-4a90-bcec-4ef385265cfb": "tochka-razvorota",
  "85c22234-4ed5-4c0e-874a-1dba1ad2e867": "volshebnoe-zerkalo",
  "267257b7-d6cd-48eb-a568-258e34fcc816": "course-sila-1-osoznavanie-tela",
  "016e58a4-f37c-4c61-96ef-513bbd28535c": "course-sila-5-vnutrenniy-rebenok",
  "7356fabe-e899-4059-8dbf-1757b19966b7": "course-sila-7-blagodarnost",
  "57eaedf7-18a3-47ac-8648-e05aadb71988": "sila-02-vosstanovlenie",
  "d043688a-095b-4888-aa93-075ee58e667c": "sila-03-vozvrat-energii",
  "c0f85936-9c91-4066-8790-d9236491f6b1": "sila-04-osvobozhdenie-ot-strahov",
  "c44c2163-8970-4398-b2f0-28d3f16892f8": "sila-06-sila-ulybki",
  "0ec8453d-f960-4d45-8906-777144620068": "sila-08-rabota-s-obidoy",
  "948ec23f-1bf9-4d01-bc00-7fd33006b5db": "sila-09-rolevye-programmy",
  "b8c8d633-afad-4135-a141-4a327c76c8d7": "sila-10-proshchenie",
  "ff361ff6-7517-428f-8819-20790b3a9d31": "sila-12-derevo",
  "0f30046b-dcdc-4ab8-8274-9635a9903ec1": "sila-13-lichnaya-sila",
  "7371576f-6484-4395-bde3-8801fda0a915": "sila-14-pereprosmotr",
  "5c52a9f4-6675-46b4-8c35-cd68202300e9": "sila-15-cel",
});
export const protectedSlug = (id) => Object.hasOwn(PROTECTED_PRODUCTS, id) ? PROTECTED_PRODUCTS[id] : null;
export const protectedProduct = (slug) => Object.keys(PROTECTED_PRODUCTS).find(id => PROTECTED_PRODUCTS[id] === slug) ?? null;
const WORKER_PREVIEWS = new Set([FIRST_PRACTICE, "267257b7-d6cd-48eb-a568-258e34fcc816", "016e58a4-f37c-4c61-96ef-513bbd28535c", "7356fabe-e899-4059-8dbf-1757b19966b7", "57eaedf7-18a3-47ac-8648-e05aadb71988", "d043688a-095b-4888-aa93-075ee58e667c", "c0f85936-9c91-4066-8790-d9236491f6b1", "c44c2163-8970-4398-b2f0-28d3f16892f8", "0ec8453d-f960-4d45-8906-777144620068", "948ec23f-1bf9-4d01-bc00-7fd33006b5db", "b8c8d633-afad-4135-a141-4a327c76c8d7", "ff361ff6-7517-428f-8819-20790b3a9d31", "0f30046b-dcdc-4ab8-8274-9635a9903ec1", "7371576f-6484-4395-bde3-8801fda0a915", "5c52a9f4-6675-46b4-8c35-cd68202300e9"]);
export const previewUrl = (id) => WORKER_PREVIEWS.has(id) ? `${AUDIO_ORIGIN}/preview/${protectedSlug(id)}` : null;

// The native audio element receives only a short-lived media ticket, never a Supabase JWT.
// Returns a disposer so logout/navigation cannot leave an entitled recording playing.
export function ticketAudio(audio, { getSession, onError, onReady = () => {}, productId = FIRST_PRACTICE }) {
  const slug = protectedSlug(productId);
  if (!slug) throw new Error("unknown_protected_product");
  let disposed = false, pending = null, timer = null, renewAt = 0;
  let restore = null, requestedPosition = null;
  const controller = new AbortController();
  const stop = () => {
    clearTimeout(timer);
    renewAt = 0;
    requestedPosition = null;
    if (restore) audio.removeEventListener("loadedmetadata", restore);
    restore = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };
  const schedule = () => {
    clearTimeout(timer);
    if (!disposed && !audio.paused && renewAt) {
      timer = setTimeout(() => refresh().catch(() => {}), Math.max(1000, renewAt - Date.now()));
    }
  };
  const refresh = () => {
    if (disposed) return Promise.resolve();
    if (pending) return pending;
    pending = (async () => {
      const session = await getSession();
      if (!session?.access_token) throw new Error("login_required");
      const response = await fetch(`${AUDIO_ORIGIN}/ticket/${slug}`, {
        method: "GET", headers: { Authorization: `Bearer ${session.access_token}` },
        cache: "no-store", credentials: "omit", signal: controller.signal,
      });
      if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "no_access" : "audio_unavailable");
      const data = await response.json();
      const url = new URL(data.url);
      const ttl = Number(data.expires_in);
      if (url.origin !== AUDIO_ORIGIN || !url.pathname.startsWith("/s/") || url.username || url.password || url.search || url.hash ||
          !Number.isFinite(ttl) || ttl < 60 || ttl > 600) throw new Error("invalid_ticket");
      if (disposed) return;
      // A native seek on an expired source can reset currentTime before the ticket arrives.
      const position = requestedPosition ?? (Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
      requestedPosition = null;
      const playing = !audio.paused;
      if (restore) audio.removeEventListener("loadedmetadata", restore);
      restore = () => {
        restore = null;
        if (disposed) return;
        if (position) audio.currentTime = position;
        if (playing) audio.play().catch(() => onError("Нажмите «Воспроизвести», чтобы продолжить."));
      };
      audio.addEventListener("loadedmetadata", restore, { once: true });
      // Normally renew 60 seconds before expiry. For shorter valid TTLs,
      // retain half the usable lifetime rather than renewing immediately.
      renewAt = Date.now() + (ttl - Math.min(60, ttl / 2)) * 1000;
      audio.src = url.href;
      audio.load();
      onReady();
    })().catch((error) => {
      if (!disposed) {
        stop();
        onError(error.message === "no_access" || error.message === "login_required"
          ? "Не удалось подтвердить доступ. Войдите в кабинет ещё раз."
          : "Не удалось загрузить медитацию. Попробуйте ещё раз.");
      }
      throw error;
    }).finally(() => { pending = null; });
    return pending;
  };
  const renewalDue = () => !disposed && renewAt > 0 && Date.now() >= renewAt;
  const onPlayIntent = () => {
    // "play" precedes "playing"; do not wait for the old source to decode.
    if (renewalDue()) refresh().catch(() => {});
  };
  const onPlaying = () => {
    if (renewalDue()) refresh().catch(() => {});
    else schedule();
  };
  const onSeek = () => {
    if (!renewalDue()) return;
    if (Number.isFinite(audio.currentTime)) requestedPosition = audio.currentTime;
    refresh().catch(() => {});
  };
  const onPause = () => clearTimeout(timer);
  const onAudioError = () => {
    // Clearing a denied/failed source may emit a late error: do not restart it.
    if (disposed || !renewAt) return;
    if (renewalDue()) refresh().catch(() => {});
    else onError("Не удалось воспроизвести медитацию. Попробуйте ещё раз.");
  };
  audio.addEventListener("play", onPlayIntent);
  audio.addEventListener("playing", onPlaying);
  audio.addEventListener("seeking", onSeek);
  audio.addEventListener("pause", onPause);
  audio.addEventListener("error", onAudioError);
  return {
    load: refresh,
    dispose() {
      disposed = true;
      controller.abort();
      audio.removeEventListener("play", onPlayIntent);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("seeking", onSeek);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onAudioError);
      stop();
    },
  };
}
