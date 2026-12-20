// Only this approved product uses the R2 Worker. Other assets keep their existing route.
export const FIRST_PRACTICE = "780d65b7-23c0-4a03-ac6e-0b6153000d2c";
export const AUDIO_ORIGIN = "https://olga-med-audio.ol-de2.workers.dev";
const SLUG = "proshchenie-i-prinyatie-roditeley";
export const previewUrl = (id) => id === FIRST_PRACTICE ? `${AUDIO_ORIGIN}/preview/${SLUG}` : null;

// The native audio element receives only a short-lived media ticket, never a Supabase JWT.
// Returns a disposer so logout/navigation cannot leave an entitled recording playing.
export function ticketAudio(audio, { getSession, onError, onReady = () => {} }) {
  let disposed = false, pending = null, timer = null, expiresAt = 0;
  let restore = null;
  const controller = new AbortController();
  const stop = () => {
    clearTimeout(timer);
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };
  const schedule = () => {
    clearTimeout(timer);
    if (!disposed && !audio.paused && expiresAt) {
      timer = setTimeout(() => refresh().catch(() => {}), Math.max(1000, expiresAt - Date.now() - 60000));
    }
  };
  const refresh = () => {
    if (disposed) return Promise.resolve();
    if (pending) return pending;
    pending = (async () => {
      const session = await getSession();
      if (!session?.access_token) throw new Error("login_required");
      const response = await fetch(`${AUDIO_ORIGIN}/ticket/${SLUG}`, {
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
      const position = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      const playing = !audio.paused;
      if (restore) audio.removeEventListener("loadedmetadata", restore);
      restore = () => {
        restore = null;
        if (disposed) return;
        if (position) audio.currentTime = position;
        if (playing) audio.play().catch(() => onError("Нажмите «Воспроизвести», чтобы продолжить."));
      };
      audio.addEventListener("loadedmetadata", restore, { once: true });
      expiresAt = Date.now() + ttl * 1000;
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
  const onPlay = () => {
    if (Date.now() >= expiresAt - 60000) refresh().catch(() => {});
    else schedule();
  };
  const onPause = () => clearTimeout(timer);
  const onAudioError = () => {
    // One renewal after expiry; never loop on a codec/network error with a fresh ticket.
    if (expiresAt && Date.now() >= expiresAt - 60000) refresh().catch(() => {});
    else onError("Не удалось воспроизвести медитацию. Попробуйте ещё раз.");
  };
  audio.addEventListener("playing", onPlay);
  audio.addEventListener("pause", onPause);
  audio.addEventListener("error", onAudioError);
  return {
    load: refresh,
    dispose() {
      disposed = true;
      controller.abort();
      audio.removeEventListener("playing", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onAudioError);
      if (restore) audio.removeEventListener("loadedmetadata", restore);
      stop();
    },
  };
}
