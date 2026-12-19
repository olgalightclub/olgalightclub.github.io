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

  const tgBox = CONFIG.telegramEnabled ? h("div", { id: "tg-login" }) : null;
  render(
    h("h1", {}, "Личный кабинет"),
    h("p", { class: "muted" }, "Здесь хранится всё, что вы купили или получили: медитации, курсы, программы. Заходите и слушайте, когда захотите."),
    message ? notice(message) : null,
    h("div", { class: "card" }, form, status),
    tgBox ? h("p", { class: "divider" }, "или") : null,
    tgBox ? h("div", { class: "card" },
      h("p", {}, h("b", {}, "Покупали в рублях через Telegram?"), " Войдите через Telegram, покупки появятся автоматически.") ,
      tgBox) : null,
  );
  if (tgBox) mountTelegramWidget(tgBox, "login");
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
        rememberPendingFree();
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
const STORE = CONFIG.storeUrl ?? "/account/meditations/";
// Разделы кабинета по согласованному эталону (карточка в Диспетчерской, 14.12). Видны всегда, даже пустые.
const SECTIONS = [
  { id: "meditations", title: "Мои медитации", lead: "Ваши медитативные практики",
    types: ["meditation"], empty: "Здесь появятся медитации, которые вы купите или получите в подарок." },
  { id: "courses", title: "Мои курсы", lead: "Ваши программы и уроки",
    types: ["course", "program", "video", "material"], empty: "Здесь появятся ваши курсы и программы." },
];
const CODES = {
  attention: "Внимание", energy: "Энергия", freedom: "Свобода", money: "Деньги", abundance: "Изобилие",
  visibility: "Проявленность", intuition: "Интуиция", purpose: "Предназначение", transformation: "Трансформация", reality: "Реальность",
};
const PENDING_KEY = "olgalight.pendingFree";

// В кабинете только то, что человек получил (купил или взял бесплатно). Витрина живёт на сайте.
async function loadMine() {
  const { data, error } = await sb.from("entitlements")
    .select("granted_at, products(id, slug, title, subtitle, cover_url, type, sort)")
    .is("revoked_at", null);
  if (error) throw error;
  return data.map((e) => e.products).filter((p) => p && p.type !== "bundle")
    .sort((a, b) => a.sort - b.sort || a.title.localeCompare(b.title, "ru"));
}

// Бесплатный продукт: человек нажал «Получить» на витрине и пришёл сюда (?get=slug).
// Слаг запоминаем, чтобы он не потерялся, пока человек входит по коду из письма.
function rememberPendingFree() {
  const slug = params.get("get");
  if (slug && /^[a-z0-9-]+$/.test(slug)) localStorage.setItem(PENDING_KEY, slug);
}
async function takePendingFree() {
  const slug = localStorage.getItem(PENDING_KEY);
  if (!slug) return null;
  localStorage.removeItem(PENDING_KEY);
  const { error } = await sb.rpc("claim_free_product", { p_slug: slug });
  return error ? null : slug;
}

// ---------- экраны ----------
async function libraryView(user) {
  const [mine, { data: profile }, { data: codes }] = await Promise.all([
    loadMine(),
    sb.from("profiles").select("name, telegram_user_id, role").eq("id", user.id).single(),
    sb.from("my_codes").select("code").order("created_at"),
  ]);

  const tile = (p) => h("a", { href: `?product=${encodeURIComponent(p.slug)}`, class: "item" },
    p.cover_url ? h("img", { src: p.cover_url, alt: "", loading: "lazy" }) : h("div", { class: "ph" }),
    h("h3", {}, p.title),
    p.subtitle ? h("span", { class: "muted" }, p.subtitle) : null,
    h("span", { class: "item-cta" }, p.type === "meditation" ? "Продолжить погружение" : "Продолжить обучение"));

  const section = (sec) => {
    const items = mine.filter((p) => sec.types.includes(p.type));
    return h("section", { class: "card section", id: sec.id },
      h("h2", {}, sec.title, items.length ? h("span", { class: "count" }, ` · ${items.length}`) : null),
      h("p", { class: "muted" }, sec.lead),
      items.length ? h("div", { class: "grid" }, items.map(tile)) : h("p", { class: "empty" }, sec.empty));
  };
  const codesSection = h("section", { class: "card section", id: "codes" },
    h("h2", {}, "Мои коды", codes?.length ? h("span", { class: "count" }, ` · ${codes.length}`) : null),
    h("p", { class: "muted" }, "Ваши Light Life Codes и практики"),
    codes?.length
      ? h("div", { class: "row" }, codes.map((c) => h("a", { class: "chip", href: `/codes/${c.code}/` }, CODES[c.code] ?? c.code)))
      : h("p", { class: "empty" }, "Здесь будут ваши коды"));

  render(
    h("h1", {}, "Мой личный кабинет"),
    h("p", { class: "muted" }, profile?.name ? `Добро пожаловать, ${profile.name}!` : "Добро пожаловать!"),
    params.get("paid") ? notice("Спасибо! Оплата прошла. Покупка появится здесь в течение минуты, обновите страницу, если её ещё нет.") : null,
    h("div", { class: "sections" }, section(SECTIONS[0]), section(SECTIONS[1]), codesSection),
    h("p", { class: "sub-nav" },
      h("a", { href: "?view=history" }, "История покупок"), " · ", h("a", { href: "?view=profile" }, "Мой профиль"),
      profile?.role === "admin" ? [" · ", h("a", { href: "admin/" }, "Админ-панель")] : null),
  );
}

async function historyView() {
  const { data } = await sb.from("purchases")
    .select("created_at, provider, amount, currency, status, products(title)")
    .order("created_at", { ascending: false });
  const amount = (r) => r.provider === "free" ? "подарок"
    : r.currency === "usd" ? `$${(r.amount / 100).toFixed(r.amount % 100 ? 2 : 0)}`
    : r.currency === "rub" ? `${r.amount} ₽` : "";
  render(
    h("a", { href: "./" }, "← Мой кабинет"),
    h("h1", {}, "История покупок"),
    data?.length
      ? h("div", { class: "card" }, data.map((r) => h("div", { class: "track" },
          h("b", {}, r.products?.title ?? "Продукт"), h("br"),
          h("span", { class: "muted" }, [new Date(r.created_at).toLocaleDateString("ru-RU"), amount(r),
            r.status === "refunded" ? "возврат" : null].filter(Boolean).join(" · ")))))
      : h("div", { class: "card" }, h("p", { class: "empty" }, "Покупок пока нет.")),
  );
}

async function profileView(user) {
  const { data: profile } = await sb.from("profiles").select("name, telegram_user_id").eq("id", user.id).single();
  const name = h("input", { type: "text", id: "name", value: profile?.name ?? "", maxlength: "80", autocomplete: "name" });
  const status = h("div");
  render(
    h("a", { href: "./" }, "← Мой кабинет"),
    h("h1", {}, "Мой профиль"),
    h("div", { class: "card" },
      h("p", { style: "margin-top:0" }, "Email: ", h("b", {}, isTgEmail(user.email) ? "вход через Telegram" : user.email)),
      h("form", { onsubmit: async (e) => {
        e.preventDefault();
        const { error } = await sb.from("profiles").update({ name: name.value.trim() || null }).eq("id", user.id);
        status.replaceChildren(notice(error ? "Не удалось сохранить." : "Сохранено.", !!error));
      } }, h("label", { for: "name" }, "Как к вам обращаться"), name,
        h("div", { class: "row" }, h("button", { class: "btn", type: "submit" }, "Сохранить"))),
      status),
    CONFIG.telegramEnabled ? settingsBlock(profile) : null,
  );
}

function settingsBlock(profile) {
  const box = h("div", { class: "card" }, h("h2", { style: "margin-top:0" }, "Telegram"));
  if (profile?.telegram_user_id) {
    box.append(h("p", {}, "Telegram привязан. Покупки в рублях появляются здесь автоматически."));
  } else {
    box.append(h("p", {}, "Если покупаете в рублях через Telegram, привяжите его один раз, и покупки появятся здесь."));
    const w = h("div");
    box.append(w);
    mountTelegramWidget(w, "link");
  }
  return box;
}

async function productView(user, slug) {
  const back = h("a", { href: "./" }, "← Мой кабинет");
  const { data: p } = await sb.from("products")
    .select("id, slug, title, subtitle, description, cover_url, product_assets(id, kind, title, is_preview, duration_sec, sort)")
    .eq("slug", slug).maybeSingle();
  const { data: ent } = p
    ? await sb.from("entitlements").select("id").eq("product_id", p.id).is("revoked_at", null).maybeSingle()
    : { data: null };
  if (!p || !ent) {
    render(back, h("div", { class: "card" },
      h("p", { style: "margin-top:0" }, "Этого пока нет в вашем кабинете. Послушать фрагмент и купить можно на сайте."),
      h("a", { class: "btn", href: STORE }, "К медитациям")));
    return;
  }
  const assets = (p.product_assets ?? []).filter((a) => !a.is_preview).sort((a, b) => a.sort - b.sort);
  render(
    back,
    h("div", { class: "card med" },
      p.cover_url ? h("img", { class: "product-cover", src: p.cover_url, alt: p.title }) : null,
      h("h1", {}, p.title),
      p.subtitle ? h("p", { class: "muted" }, p.subtitle) : null,
      p.description ? h("p", {}, p.description) : null,
      ...assets.map((a) => track(a)),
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
let shownFor; // для какого пользователя уже показан экран (undefined = ещё ничего)
async function route() {
  const { data: { session } } = await sb.auth.getSession();
  shownFor = session?.user.id ?? null;
  const logout = document.getElementById("logout");
  if (!session) { logout.hidden = true; loginView(params.get("get") ? "Войдите, и подарок сразу появится в вашем кабинете." : params.get("paid") ? "Оплата прошла! Мы отправили письмо с кодом на email, который вы указали при оплате. Введите этот email ниже." : null); return; }
  logout.hidden = false;
  let slug = params.get("product");
  if (!claimed) {
    claimed = true;
    await sb.rpc("claim_my_purchases");
    const free = await takePendingFree();
    if (free) { slug = free; history.replaceState(null, "", `?product=${free}`); }
  }
  try {
    const view = params.get("view");
    if (slug) await productView(session.user, slug);
    else if (view === "history") await historyView();
    else if (view === "profile") await profileView(session.user);
    else await libraryView(session.user);
  } catch (e) {
    console.error(e);
    render(notice("Не удалось загрузить кабинет. Обновите страницу.", true));
  }
}

document.getElementById("logout").addEventListener("click", async () => { await sb.auth.signOut(); location.href = "./"; });
// Перерисовываем только если вошёл/вышел другой человек: supabase-js повторяет SIGNED_IN
// при возврате на вкладку, и без этой проверки форма профиля сбрасывалась бы во время ввода.
sb.auth.onAuthStateChange((event, session) => {
  if ((event === "SIGNED_IN" || event === "SIGNED_OUT") && shownFor !== undefined && (session?.user.id ?? null) !== shownFor) setTimeout(route, 0);
});
rememberPendingFree();
route();
