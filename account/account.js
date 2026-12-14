// Личный кабинет Olga Light. Без сборки: обычный модуль + supabase-js (vendor).
import { CONFIG } from "./config.js";

const sb = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
document.getElementById("contact").href = `mailto:${CONFIG.contactEmail}`;
document.getElementById("contact").textContent = CONFIG.contactEmail;

// ---------- мелочи ----------
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null) el.append(c instanceof Node ? c : String(c));
  return el;
}
const render = (...nodes) => app.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false));
const notice = (text, isError = false) => h("div", { class: "notice" + (isError ? " error" : "") }, text);
const money = (p) => [
  p.price_usd_cents != null ? `$${(p.price_usd_cents / 100).toFixed(p.price_usd_cents % 100 ? 2 : 0)}` : null,
  p.price_rub != null ? `${p.price_rub.toLocaleString("ru-RU")} ₽` : null,
].filter(Boolean).join(" / ");
const isTgEmail = (e) => (e ?? "").endsWith("@telegram.olgalightclub.com");

async function callFn(name, body) {
  const { data, error } = await sb.functions.invoke(name, { body });
  if (error) {
    let code = "error";
    try { code = (await error.context.json()).error ?? code; } catch { /* нет тела */ }
    throw new Error(code);
  }
  return data;
}

// ---------- вход ----------
function loginView(message) {
  const email = h("input", { type: "email", id: "email", autocomplete: "email", required: true, placeholder: "you@example.com" });
  const status = h("div");
  const sendBtn = h("button", { class: "btn", type: "submit" }, "Получить код");

  const form = h("form", {
    onsubmit: async (e) => {
      e.preventDefault();
      sendBtn.disabled = true;
      const addr = email.value.trim().toLowerCase();
      const { error } = await sb.auth.signInWithOtp({
        email: addr, options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/account/` },
      });
      sendBtn.disabled = false;
      // Письмо с кодом только что уже отправлено (например, сразу после оплаты): просто ждём код.
      if (error && error.code === "over_email_send_rate_limit") { codeStep(addr, true); return; }
      if (error) { status.replaceChildren(notice("Не получилось отправить письмо. Попробуйте через минуту.", true)); return; }
      codeStep(addr);
    },
  },
    h("label", { for: "email" }, "Ваш email"),
    email,
    h("div", { class: "row" }, sendBtn),
    h("p", { class: "muted" }, "Пароль не нужен: мы пришлём на почту код для входа. Если покупали через Stripe, укажите email, который вводили при оплате."),
  );

  const tgBox = h("div", { id: "tg-login" });
  render(
    h("h1", {}, "Личный кабинет"),
    h("p", { class: "muted" }, "Здесь живут ваши медитации: заходите и слушайте, когда захотите."),
    message ? notice(message) : null,
    h("div", { class: "card" }, form, status),
    h("p", { class: "divider" }, "или"),
    h("div", { class: "card" },
      h("p", {}, h("b", {}, "Покупали в рублях через Telegram?"), " Войдите через Telegram, медитации появятся автоматически."),
      tgBox),
  );
  mountTelegramWidget(tgBox, "login");
}

function codeStep(addr, alreadySent = false) {
  const code = h("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "10", id: "code", required: true });
  const status = h("div");
  const btn = h("button", { class: "btn", type: "submit" }, "Войти");
  render(
    h("h1", {}, "Проверьте почту"),
    h("p", {}, alreadySent ? "Письмо с кодом уже отправлено на " : "Мы отправили письмо на ", h("b", {}, addr),
      ". Введите код из письма или просто нажмите в нём на кнопку."),
    h("div", { class: "card" }, h("form", {
      onsubmit: async (e) => {
        e.preventDefault();
        btn.disabled = true;
        const { error } = await sb.auth.verifyOtp({ email: addr, token: code.value.trim(), type: "email" });
        btn.disabled = false;
        if (error) status.replaceChildren(notice("Код не подошёл или устарел. Запросите новый.", true));
      },
    }, h("label", { for: "code" }, "Код из письма"), code, h("div", { class: "row" }, btn,
      h("button", { type: "button", class: "link", onclick: () => loginView() }, "Изменить email"))), status),
    h("p", { class: "muted" }, "Письма нет? Проверьте «Спам» и «Промоакции»."),
  );
  code.focus();
}

// Telegram Login Widget. mode: "login" (вход) или "link" (привязка к текущему аккаунту).
function mountTelegramWidget(container, mode) {
  window.onTelegramAuth = async (tg) => {
    container.replaceChildren(h("p", { class: "muted" }, "Проверяем…"));
    try {
      if (mode === "login") {
        const { token_hash } = await callFn("telegram-auth", { mode, tg });
        const { error } = await sb.auth.verifyOtp({ token_hash, type: "email" });
        if (error) throw error;
      } else {
        await callFn("telegram-auth", { mode, tg });
        await sb.rpc("claim_my_purchases");
        route();
      }
    } catch (e) {
      const msg = e.message === "telegram_taken"
        ? "Этот Telegram уже привязан к другому аккаунту. Напишите нам, поможем."
        : "Не получилось войти через Telegram. Попробуйте ещё раз.";
      container.replaceChildren(notice(msg, true));
    }
  };
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://telegram.org/js/telegram-widget.js?22";
  s.setAttribute("data-telegram-login", CONFIG.telegramBot);
  s.setAttribute("data-size", "large");
  s.setAttribute("data-radius", "20");
  s.setAttribute("data-request-access", "write");
  s.setAttribute("data-onauth", "onTelegramAuth(user)");
  container.append(s);
}

// ---------- данные ----------
async function loadLibrary() {
  const [{ data: products, error: e1 }, { data: ents, error: e2 }] = await Promise.all([
    sb.from("products").select("id, slug, title, subtitle, cover_url, price_usd_cents, price_rub, stripe_price_id, tribute_url, type, sort")
      .eq("status", "published").order("sort"),
    sb.from("entitlements").select("product_id").is("revoked_at", null),
  ]);
  if (e1 || e2) throw e1 || e2;
  const owned = new Set(ents.map((e) => e.product_id));
  return { mine: products.filter((p) => owned.has(p.id)), others: products.filter((p) => !owned.has(p.id)) };
}

// ---------- экраны ----------
async function libraryView(user) {
  const { mine, others } = await loadLibrary();
  const { data: profile } = await sb.from("profiles").select("name, telegram_user_id").eq("id", user.id).single();

  const tile = (p, owned) => h("div", { class: "item" },
    h("a", { href: `?product=${encodeURIComponent(p.slug)}`, class: "item" },
      p.cover_url ? h("img", { src: p.cover_url, alt: "", loading: "lazy" }) : h("div", { class: "ph" }),
      h("h3", {}, p.title)),
    p.subtitle ? h("span", { class: "muted" }, p.subtitle) : null,
    owned ? null : buyButtons(p));

  const who = isTgEmail(user.email) ? "вход через Telegram" : user.email;
  render(
    h("h1", {}, profile?.name ? `Здравствуйте, ${profile.name}` : "Мои медитации"),
    h("p", { class: "muted" }, who),
    params.get("paid") ? notice("Спасибо! Оплата прошла. Медитация появится здесь в течение минуты, обновите страницу, если её ещё нет.") : null,
    mine.length
      ? h("div", { class: "grid" }, mine.map((p) => tile(p, true)))
      : h("div", { class: "card" }, "Пока здесь пусто. Купленные медитации появятся в этом разделе."),
    others.length ? h("h2", {}, "Другие медитации") : null,
    others.length ? h("div", { class: "grid" }, others.map((p) => tile(p, false))) : null,
    settingsBlock(profile),
  );
}

function buyButtons(p) {
  const row = h("div", { class: "row" });
  if (p.stripe_price_id && p.price_usd_cents != null) {
    const b = h("button", { class: "btn", onclick: async () => {
      b.disabled = true;
      try { location.href = (await callFn("create-checkout", { slug: p.slug })).url; }
      catch { b.disabled = false; alert("Оплата сейчас недоступна, попробуйте позже."); }
    } }, `Купить $${(p.price_usd_cents / 100).toFixed(p.price_usd_cents % 100 ? 2 : 0)}`);
    row.append(b);
  }
  if (p.tribute_url && p.price_rub != null) {
    row.append(h("a", { class: "btn secondary", href: p.tribute_url, target: "_blank", rel: "noopener" },
      `${p.price_rub.toLocaleString("ru-RU")} ₽ через Telegram`));
  }
  return row;
}

function settingsBlock(profile) {
  const box = h("div", { class: "card" }, h("h2", { style: "margin-top:0" }, "Telegram"));
  if (profile?.telegram_user_id) {
    box.append(h("p", {}, "Telegram привязан. Покупки в рублях появляются здесь автоматически."));
  } else {
    box.append(h("p", {}, "Если покупаете в рублях через Telegram, привяжите его один раз, и медитации появятся здесь."));
    const w = h("div");
    box.append(w);
    mountTelegramWidget(w, "link");
  }
  return box;
}

async function productView(user, slug) {
  const { data: p } = await sb.from("products")
    .select("id, slug, title, subtitle, description, cover_url, price_usd_cents, price_rub, stripe_price_id, tribute_url, product_assets(id, kind, title, is_preview, duration_sec, sort)")
    .eq("slug", slug).maybeSingle();
  if (!p) { render(notice("Медитация не найдена."), h("a", { href: "./" }, "← Мои медитации")); return; }
  const { data: ent } = await sb.from("entitlements").select("id").eq("product_id", p.id).is("revoked_at", null).maybeSingle();
  const assets = (p.product_assets ?? []).sort((a, b) => a.sort - b.sort);
  const visible = ent ? assets.filter((a) => !a.is_preview) : assets.filter((a) => a.is_preview);

  render(
    h("a", { href: "./" }, "← Мои медитации"),
    h("div", { class: "card med" },
      h("h1", {}, p.title),
      p.subtitle ? h("p", { class: "muted" }, p.subtitle) : null,
      p.description ? h("p", {}, p.description) : null,
      ...visible.map((a) => track(a)),
      ent ? null : h("div", {},
        h("p", {}, visible.length ? "Это фрагмент. Полная медитация откроется после покупки." : "Медитация откроется после покупки."),
        buyButtons(p)),
    ),
  );
}

// Плеер: только прослушивание. Ссылка временная; если устарела, берём новую и продолжаем с того же места.
function track(asset) {
  const wrap = h("div", { class: "track" }, h("b", {}, asset.title));
  if (asset.kind === "audio") {
    const audio = h("audio", { controls: true, preload: "none", controlslist: "nodownload", oncontextmenu: (e) => e.preventDefault() });
    let loading = null;
    const load = async (resumeAt = 0) => {
      loading ??= callFn("get-asset-url", { asset_id: asset.id }).finally(() => { loading = null; });
      const { url } = await loading;
      audio.src = url;
      if (resumeAt) audio.addEventListener("loadedmetadata", () => { audio.currentTime = resumeAt; audio.play(); }, { once: true });
    };
    // Ссылку берём сразу (preload="none": сам звук не грузится до нажатия «плей»),
    // иначе встроенные кнопки плеера неактивны.
    load().catch(() => wrap.append(notice("Не удалось загрузить медитацию. Обновите страницу.", true)));
    // Ссылка устарела (страница была открыта долго): берём новую и продолжаем с того же места.
    let retries = 0;
    audio.addEventListener("error", () => {
      if (!audio.src || retries++ > 2) return;
      load(audio.currentTime).catch(() => {});
    });
    audio.addEventListener("playing", () => { retries = 0; });
    wrap.append(audio);
  } else {
    const b = h("button", { class: "btn secondary", onclick: async () => {
      const { url } = await callFn("get-asset-url", { asset_id: asset.id });
      window.open(url, "_blank", "noopener");
    } }, asset.kind === "pdf" ? "Открыть PDF" : "Открыть");
    wrap.append(h("div", { class: "row" }, b));
  }
  return wrap;
}

// ---------- маршрутизация ----------
let claimed = false;
async function route() {
  const { data: { session } } = await sb.auth.getSession();
  const logout = document.getElementById("logout");
  if (!session) { logout.hidden = true; loginView(params.get("paid") ? "Оплата прошла! Мы отправили письмо с кодом на email, который вы указали при оплате. Введите этот email ниже." : null); return; }
  logout.hidden = false;
  if (!claimed) { claimed = true; await sb.rpc("claim_my_purchases"); }
  try {
    const slug = params.get("product");
    if (slug) await productView(session.user, slug);
    else await libraryView(session.user);
  } catch (e) {
    console.error(e);
    render(notice("Не удалось загрузить кабинет. Обновите страницу.", true));
  }
}

document.getElementById("logout").addEventListener("click", async () => { await sb.auth.signOut(); location.href = "./"; });
sb.auth.onAuthStateChange((event) => { if (event === "SIGNED_IN" || event === "SIGNED_OUT") setTimeout(route, 0); });
route();
