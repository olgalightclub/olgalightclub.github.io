// Личный кабинет Olga Light. Без сборки: обычный модуль + supabase-js (vendor).
import { CONFIG } from "./config.js";
import { FIRST_PRACTICE, ticketAudio, protectedSlug, protectedProduct } from "./meditation-audio.js?v=20261226-sila-first-six";
import { FIRST_PRACTICE_SLUG, watchEntitlement } from "./payment-status.js";
const mediaDisposers = new Set();
let stopPaymentWatch = null;
function stopMedia() {
  stopPaymentWatch?.();
  stopPaymentWatch = null;
  for (const dispose of mediaDisposers) dispose();
  mediaDisposers.clear();
}
window.addEventListener("pagehide", () => { ++routeRevision; stopMedia(); });
window.addEventListener("pageshow", (event) => { if (event.persisted) route(); });

// Bound authentication requests so an interrupted connection cannot leave the form waiting forever.
// Preserve every request header and the caller's cancellation signal.
async function authFetch(input, init = {}) {
  const url = typeof input === "string" ? input : input.url;
  if (!url.startsWith(`${CONFIG.supabaseUrl}/auth/v1/`)) return fetch(input, init);
  const controller = new AbortController();
  const upstream = init.signal || (typeof input === "object" ? input.signal : null);
  const cancel = () => controller.abort();
  if (upstream?.aborted) cancel();
  else upstream?.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, 20000);
  try { return await fetch(input, { ...init, signal: controller.signal }); }
  finally { clearTimeout(timer); upstream?.removeEventListener("abort", cancel); }
}

const sb = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
  global: { fetch: authFetch },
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
// Only the pending address and display name are stored, never the OTP or a session token.
const LOGIN_KEY = "olgalight.pendingLogin.v1";
const LOGIN_TTL = 15 * 60 * 1000;
function readPendingLogin() {
  try {
    const p = JSON.parse(localStorage.getItem(LOGIN_KEY));
    if (p && typeof p.email === "string" && Number.isFinite(p.sentAt) && Date.now() - p.sentAt < LOGIN_TTL) return p;
    localStorage.removeItem(LOGIN_KEY);
  } catch { /* Browser storage can be unavailable. */ }
  return null;
}
function savePendingLogin(p) { try { localStorage.setItem(LOGIN_KEY, JSON.stringify(p)); } catch {} }
function clearPendingLogin() { try { localStorage.removeItem(LOGIN_KEY); } catch {} }
function displayNames(user, profile) {
  const meta = user.user_metadata ?? {};
  return { first: meta.first_name || profile?.name?.split(" ")[0] || "", last: meta.last_name || profile?.name?.split(" ").slice(1).join(" ") || "" };
}

function authErrorText(error, mode) {
  const code = error?.code || "";
  if (code === "email_not_confirmed") return "Сначала подтверди email по ссылке в письме. Проверь также папку «Спам».";
  if (code === "weak_password") return "Выбери более надёжный пароль, не меньше 8 символов.";
  if (["email_address_invalid", "validation_failed"].includes(code)) return "Проверь email и заполненные поля.";
  if (["over_email_send_rate_limit", "over_request_rate_limit"].includes(code) || error?.status === 429) return "Слишком много попыток. Подожди несколько минут и попробуй ещё раз.";
  if (code === "signup_disabled") return "Регистрация временно недоступна. Напиши на ol@olgalightclub.com, мы поможем.";
  if (error?.name === "AuthRetryableFetchError" || error?.name === "AbortError" || error instanceof TypeError) return "Не удалось получить ответ сервера. Проверь соединение. Если страница открыта внутри Telegram или другой программы, открой её в обычном браузере и попробуй снова. Проверь почту перед повторной регистрацией.";
  return mode === "signin" ? "Не удалось войти. Проверь email и пароль или восстанови пароль." : mode === "code" ? "Не удалось отправить код. Проверь адрес и попробуй позже." : "Не удалось создать кабинет. Если аккаунт уже есть, выбери «Войти» или восстанови пароль. Если нет, напиши на ol@olgalightclub.com.";
}

function confirmationView(addr) {
  render(h("h1", {}, "Подтверди email"), h("div", { class: "card login-card" },
    h("p", {}, "Запрос принят. Теперь открой письмо для ", h("b", {}, addr), " и нажми ссылку подтверждения."),
    h("p", {}, "Если письма нет, проверь папку «Спам». Доставка может занять несколько минут."),
    h("p", {}, "После подтверждения вернись на сайт и войди с email и паролем. Если кабинет на этот адрес уже создан, можно сразу перейти ко входу."),
    h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: () => loginView(null, "signin") }, "Перейти ко входу")),
    h("p", { class: "muted" }, "Нужна помощь? ", h("a", { href: `mailto:${CONFIG.contactEmail}` }, CONFIG.contactEmail))));
  app.querySelector("h1").setAttribute("tabindex", "-1");
  app.querySelector("h1").focus();
  app.scrollIntoView?.({ block: "start" });
}

function loginView(message = params.get("club") === "join" ? "Войди, чтобы присоединиться к Light Star Club." : null, mode = "signin") {
  const email = h("input", { type: "email", id: "email", autocomplete: "email", required: true, placeholder: "you@example.com" });
  const password = h("input", { type: "password", id: "password", autocomplete: mode === "signup" ? "new-password" : "current-password", required: mode !== "code", minlength: "8" });
  const status = h("div", { role: "status", "aria-live": "polite", tabindex: "-1" });
  const btn = h("button", { class: "btn", type: "submit" }, mode === "signup" ? "Создать кабинет" : mode === "code" ? "Получить код" : "Войти");
  const first = mode === "signup" ? h("input", { type: "text", id: "first-name", autocomplete: "given-name", required: true, maxlength: "80" }) : null;
  const last = mode === "signup" ? h("input", { type: "text", id: "last-name", autocomplete: "family-name", required: true, maxlength: "80" }) : null;
  const consent = mode === "signup" ? h("input", { type: "checkbox", id: "newsletter-consent", required: true }) : null;
  const form = h("form", { onsubmit: async e => {
    e.preventDefault();
    if (btn.disabled) return;
    btn.disabled = true;
    btn.textContent = mode === "signup" ? "Создаём кабинет…" : mode === "code" ? "Отправляем код…" : "Входим…";
    form.setAttribute("aria-busy", "true");
    status.replaceChildren(notice("Отправляем запрос. Пожалуйста, подожди."));
    const addr = email.value.trim().toLowerCase();
    try {
      if (mode === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email: addr, password: password.value });
        if (error) throw error;
        await route();
      } else if (mode === "code") {
        const { error } = await sb.auth.signInWithOtp({ email: addr, options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/account/?club=join` } });
        if (error) throw error;
        savePendingLogin({ email: addr, sentAt: Date.now() });
        codeStep(addr);
      } else {
        if (!consent.checked) { status.replaceChildren(notice("Подтверди согласие на письма, чтобы создать кабинет.", true)); return; }
        const { data, error } = await sb.auth.signUp({ email: addr, password: password.value, options: {
          emailRedirectTo: `${location.origin}/account/?club=join`,
          data: { first_name: first.value.trim(), last_name: last.value.trim(), newsletter_opt_in: true }
        } });
        if (error) throw error;
        if (data.session) await route();
        else { password.value = ""; confirmationView(addr); }
      }
    } catch (error) {
      status.replaceChildren(notice(authErrorText(error, mode), true));
      status.focus();
      status.scrollIntoView?.({ block: "nearest" });
    } finally {
      btn.disabled = false;
      btn.textContent = mode === "signup" ? "Создать кабинет" : mode === "code" ? "Получить код" : "Войти";
      form.removeAttribute("aria-busy");
    }
  } },
    ...(mode === "signup" ? [h("label", { for: "first-name" }, "Имя"), first, h("label", { for: "last-name" }, "Фамилия"), last] : []),
    h("label", { for: "email" }, "Email"), email,
    ...(mode === "code" ? [] : [h("label", { for: "password" }, "Пароль (не меньше 8 символов)"), password]),
    ...(mode === "signup" ? [h("label", { class: "signup-consent", for: "newsletter-consent" }, consent, "Согласна получать письма Olga Light о практиках, встречах и материалах. Отписаться можно в любом письме."), h("p", { class: "muted" }, h("a", { href: "/privacy/" }, "Как используются данные"))] : []),
    status, h("div", { class: "row" }, btn));
  const modes = h("p", { class: "sub-nav" },
    mode !== "signin" ? h("button", { type: "button", class: "link", onclick: () => loginView(message, "signin") }, "Уже есть кабинет? Войти") : null,
    mode === "signin" ? h("button", { type: "button", class: "link", onclick: () => loginView(message, "signup") }, "Создать кабинет") : null,
    mode === "signin" ? [" · ", h("button", { type: "button", class: "link", onclick: () => loginView(message, "code") }, "Войти по коду"), " · ",
      h("button", { type: "button", class: "link", onclick: () => resetPasswordView() }, "Забыл пароль")] : null);
  render(h("h1", {}, mode === "signup" ? "Создать личный кабинет" : "Вход в личный кабинет"),
    message ? notice(mode === "signup" && params.get("club") === "join" ? "Создай кабинет, чтобы присоединиться к Light Star Club." : message) : null, h("div", { class: "card login-card" }, form), modes);
}
function resetPasswordView() {
  const email = h("input", { type: "email", autocomplete: "email", required: true, placeholder: "you@example.com" });
  const status = h("div", { role: "status" });
  const btn = h("button", { class: "btn", type: "submit" }, "Отправить ссылку");
  render(h("h1", {}, "Восстановить пароль"), h("div", { class: "card login-card" },
    h("form", { onsubmit: async e => { e.preventDefault(); btn.disabled = true;
      const { error } = await sb.auth.resetPasswordForEmail(email.value.trim().toLowerCase(), { redirectTo: `${location.origin}/account/?reset=1` });
      status.replaceChildren(notice(error ? "Не удалось отправить письмо. Попробуй позже." : "Если этот email зарегистрирован, письмо со ссылкой уже отправлено.", Boolean(error))); btn.disabled = false;
    } }, h("label", {}, "Email"), email, h("div", { class: "row" }, btn)), status),
    h("button", { type: "button", class: "link", onclick: () => loginView() }, "Вернуться ко входу"));
}
function passwordView() {
  const pass = h("input", { type: "password", autocomplete: "new-password", minlength: "8", required: true });
  const repeat = h("input", { type: "password", autocomplete: "new-password", minlength: "8", required: true });
  const status = h("div", { role: "status" });
  const btn = h("button", { class: "btn", type: "submit" }, "Сохранить пароль");
  render(h("h1", {}, "Пароль для входа"), h("p", {}, "После сохранения ты сможешь входить по email и паролю в любом браузере."),
    h("div", { class: "card login-card" }, h("form", { onsubmit: async e => {
      e.preventDefault(); if (pass.value !== repeat.value) { status.replaceChildren(notice("Пароли не совпадают.", true)); return; }
      btn.disabled = true; const { error } = await sb.auth.updateUser({ password: pass.value });
      if (error) { status.replaceChildren(notice("Не удалось сохранить пароль. Попробуй ещё раз.", true)); btn.disabled = false; return; }
      history.replaceState(null, "", "/account/"); await route();
    } }, h("label", {}, "Новый пароль"), pass, h("label", {}, "Повтори пароль"), repeat, h("div", { class: "row" }, btn)), status));
}

function codeStep(addr) {
  const code = h("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "10", id: "code", required: true, pattern: "[0-9]{6,10}" });
  const status = h("div", { role: "status" });
  const btn = h("button", { class: "btn", type: "submit" }, "Войти");
  render(
    h("h1", {}, "Введите код из письма"),
    h("p", {}, "Код для входа на ", h("b", {}, addr), ". Можно перейти в почту и вернуться: поле для кода останется здесь."),
    h("div", { class: "card login-card" }, h("form", {
      onsubmit: async (e) => {
        e.preventDefault();
        if (btn.disabled) return;
        btn.disabled = true;
        try {
          const { error } = await sb.auth.verifyOtp({ email: addr, token: code.value.replace(/\s/g, ""), type: "email" });
          if (error) { status.replaceChildren(notice("Код не подошёл или устарел. Проверьте последнее письмо или запросите новый код.", true)); return; }
          await route();
        } catch { status.replaceChildren(notice("Не удалось войти. Проверьте соединение и попробуйте ещё раз.", true)); }
        finally { btn.disabled = false; }
      },
    }, h("label", { for: "code" }, "Код из письма"), code, h("div", { class: "row" }, btn,
      h("button", { type: "button", class: "link", onclick: () => { clearPendingLogin(); loginView(); } }, "Другой email или новый код"))), status),
    h("p", { class: "muted" }, "Письма нет? Проверь «Спам» и «Промоакции». Можно также перейти по ссылке в письме: она откроет вход в том браузере."),
  );
  code.addEventListener("input", () => { code.value = code.value.replace(/\s/g, ""); });
  code.focus();
}

async function saveNames(user, firstName, lastName) {
  const name = [firstName, lastName].filter(Boolean).join(" ");
  // Display metadata is never used to grant access or determine an account role.
  const { error: authError } = await sb.auth.updateUser({ data: { first_name: firstName, last_name: lastName } });
  if (authError) throw authError;
  const { data, error } = await sb.from("profiles").update({ name }).eq("id", user.id).select("id").single();
  if (error || !data) throw error || new Error("profile_not_saved");
}
function completeProfileView(user, names = {}) {
  const first = h("input", { id: "first-name", type: "text", autocomplete: "given-name", required: true, maxlength: "80", value: names.first || "" });
  const last = h("input", { id: "last-name", type: "text", autocomplete: "family-name", required: true, maxlength: "80", value: names.last || "" });
  const status = h("div", { role: "status" });
  const btn = h("button", { class: "btn", type: "submit" }, "Продолжить");
  render(h("h1", {}, "Вход в личный кабинет"),
    h("div", { class: "card login-card" }, h("form", { onsubmit: async (e) => {
      e.preventDefault();
      const f = first.value.trim(), l = last.value.trim();
      if (!f || !l || btn.disabled) return;
      btn.disabled = true;
      try { await saveNames(user, f, l); clearPendingLogin(); await route(); }
      catch { status.replaceChildren(notice("Не получилось сохранить имя. Попробуйте ещё раз.", true)); }
      finally { btn.disabled = false; }
    } }, h("label", { for: "first-name" }, "Имя"), first,
      h("label", { for: "last-name" }, "Фамилия"), last,
      h("p", { class: "muted" }, user.email || ""), h("div", { class: "row" }, btn)), status));
}

function newsletterCard(user, profile) {
  const key = `olgalight.newsletterPrompt.v1.${user.id}`;
  let dismissed = false;
  try { dismissed = localStorage.getItem(key) === "dismissed"; } catch {}
  const firstName = displayNames(user, profile).first;
  const form = h("form", { action: "https://mailchi.us17.list-manage.com/subscribe/post", method: "post", target: "_blank", rel: "noopener" },
    h("input", { type: "hidden", name: "u", value: "0c55be8130b15e6921b5e93b4" }),
    h("input", { type: "hidden", name: "id", value: "080aca0a28" }),
    h("label", { for: "newsletter-name" }, "Имя"), h("input", { id: "newsletter-name", name: "MERGE1", autocomplete: "given-name", required: true, value: firstName }),
    h("label", { for: "newsletter-email" }, "Email для обновлений"), h("input", { id: "newsletter-email", name: "MERGE0", type: "email", autocomplete: "email", required: true, value: isTgEmail(user.email) ? "" : user.email || "" }),
    h("div", { class: "newsletter-trap", "aria-hidden": "true" }, h("input", { type: "text", name: "b_email", tabindex: "-1", autocomplete: "off" })),
    h("div", { class: "row" }, h("button", { class: "btn", type: "submit" }, "Подписаться на обновления")),
    h("p", { class: "hint muted" }, "Нажимая «Подписаться», вы соглашаетесь получать письма от Olga Light. Отписаться можно в любом письме. ", h("a", { href: "/privacy/" }, "О данных")));
  const details = h("details", {}, h("summary", {}, "Подписаться на обновления"), form);
  const box = h("aside", { class: "card newsletter-card", "aria-label": "Обновления Olga Light" },
    h("h2", {}, "Чтобы нам не теряться"), h("p", {}, "Подпишись на обновления. Буду рассказывать о новых практиках и встречах."), details);
  if (!dismissed && !profile?.newsletter_opt_in_at) {
    box.classList.add("newsletter-prompt");
    const close = h("button", { type: "button", class: "link newsletter-close", "aria-label": "Закрыть приглашение", onclick: () => {
      try { localStorage.setItem(key, "dismissed"); } catch {}
      box.classList.remove("newsletter-prompt"); close.remove();
    } }, "Позже");
    box.prepend(close);
  }
  return profile?.newsletter_opt_in_at ? null : box;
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
async function loadMine(userId) {
  const { data, error } = await sb.from("entitlements")
    .select("granted_at, products(id, slug, title, subtitle, cover_url, type, sort)")
    .eq("user_id", userId).is("revoked_at", null);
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
async function libraryView(user, revision) {
  const [mine, { data: profile }, { data: codes }] = await Promise.all([
    loadMine(user.id),
    sb.from("profiles").select("name, telegram_user_id, role, newsletter_opt_in_at").eq("id", user.id).single(),
    sb.from("my_codes").select("code").eq("user_id", user.id).order("created_at"),
  ]);
  if (revision !== routeRevision) return;

  const tile = (p) => h("a", { href: `?product=${encodeURIComponent(p.slug)}`, class: "item" },
    p.cover_url ? h("img", { src: p.cover_url, alt: "", loading: "lazy" }) : h("div", { class: "ph" }),
    h("h3", { class: p.cover_url && p.type === "meditation" ? "sr-only" : null }, p.title),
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

  // The redirect is merely a reason to show status; access is read from the
  // current user's server-returned entitlements, never from a query parameter.
  const paidProduct = params.get("paid_product");
  const paymentReturn = params.get("paid") === "1";
  const returnedProduct = protectedProduct(paidProduct);
  const firstPracticeReturn = paymentReturn && Boolean(returnedProduct);
  const ownsFirstPractice = (products) => products.some((p) => p.id === returnedProduct && p.slug === paidProduct);
  const practiceAvailable = firstPracticeReturn && ownsFirstPractice(mine);
  const paymentMessage = h("p", {}, practiceAvailable
    ? "Доступ открыт. Практика уже в разделе «Мои медитации»."
    : firstPracticeReturn
      ? "Проверяем оплату. Практика появится в разделе «Мои медитации» после подтверждения."
      : "Проверяем статус покупки. Подтверждённые покупки появятся в вашем кабинете.");
  const paymentStatus = paymentReturn ? h("div", { role: "status", class: "notice" },
    paymentMessage,
    practiceAvailable ? null : h("button", { type: "button", class: "link", onclick: () => location.reload() }, "Обновить статус")
  ) : null;

  render(
    h("h1", {}, "Мой личный кабинет"),
    h("p", { class: "muted" }, displayNames(user, profile).first ? `Добро пожаловать, ${displayNames(user, profile).first}!` : "Добро пожаловать!"),
    paymentStatus,
    h("div", { class: "sections" }, section(SECTIONS[0]), section(SECTIONS[1]), codesSection,
      h("section", { class: "card section", id: "club" },
        h("h2", {}, "Light Star Club"),
        h("p", { class: "muted" }, "Встречи, книжный клуб и библиотека для участников."),
        h("a", { class: "btn", href: "/account/club/" }, "Открыть клуб"))),
    newsletterCard(user, profile),
    h("p", { class: "sub-nav" },
      h("a", { href: "?view=history" }, "История покупок"), " · ", h("a", { href: "?view=profile" }, "Мой профиль"), " · ", h("a", { href: "?view=password" }, "Пароль"),
      profile?.role === "admin" ? [" · ", h("a", { href: "admin/" }, "Админ-панель")] : null),
  );

  // A delayed webhook should appear without forcing a manual page refresh.
  // Check only the first-practice return context; every attempt uses the
  // signed-in buyer's current server entitlements. The URL cannot grant access.
  if (firstPracticeReturn && !practiceAvailable) {
    stopPaymentWatch = watchEntitlement({
      isCurrent: () => revision === routeRevision && shownFor === user.id,
      check: async () => {
        const { data: { session } } = await sb.auth.getSession();
        if (revision !== routeRevision || session?.user.id !== user.id) return false;
        return ownsFirstPractice(await loadMine(user.id));
      },
      onGranted: () => { if (revision === routeRevision) route(); },
      onTimeout: () => {
        paymentMessage.textContent = "Подтверждение оплаты пока не получено. Вы можете обновить статус чуть позже.";
      },
    });
  }
}

async function historyView(user, revision) {
  const { data } = await sb.from("purchases")
    .select("created_at, provider, amount, currency, status, products(title)")
    .eq("user_id", user.id).order("created_at", { ascending: false });
  if (revision !== routeRevision) return;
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

async function profileView(user, revision) {
  const { data: profile } = await sb.from("profiles").select("name, telegram_user_id").eq("id", user.id).single();
  if (revision !== routeRevision) return;
  const names = displayNames(user, profile);
  const first = h("input", { type: "text", id: "profile-first", value: names.first, maxlength: "80", autocomplete: "given-name", required: true });
  const last = h("input", { type: "text", id: "profile-last", value: names.last, maxlength: "80", autocomplete: "family-name", required: true });
  const status = h("div", { role: "status" });
  const btn = h("button", { class: "btn", type: "submit" }, "Сохранить");
  render(h("a", { href: "./" }, "← Мой кабинет"), h("h1", {}, "Мой профиль"),
    h("div", { class: "card login-card" },
      h("p", {}, "Email: ", h("b", {}, isTgEmail(user.email) ? "вход через Telegram" : user.email)),
      h("form", { onsubmit: async (e) => {
        e.preventDefault();
        const f = first.value.trim(), l = last.value.trim();
        if (!f || !l || btn.disabled) return;
        btn.disabled = true;
        try { await saveNames(user, f, l); status.replaceChildren(notice("Сохранено.")); }
        catch { status.replaceChildren(notice("Не удалось сохранить. Попробуйте ещё раз.", true)); }
        finally { btn.disabled = false; }
      } }, h("label", { for: "profile-first" }, "Имя"), first,
        h("label", { for: "profile-last" }, "Фамилия"), last,
        h("div", { class: "row" }, btn)), status),
    CONFIG.telegramEnabled ? settingsBlock(profile) : null);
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

async function productView(user, slug, revision) {
  const back = h("a", { href: "./" }, "← Мой кабинет");
  const { data: p } = await sb.from("products")
    .select("id, slug, title, subtitle, description, cover_url, product_assets(id, kind, title, is_preview, duration_sec, sort)")
    .eq("slug", slug).maybeSingle();
  if (revision !== routeRevision) return;
  const { data: ent } = p
    ? await sb.from("entitlements").select("id").eq("product_id", p.id).eq("user_id", user.id).is("revoked_at", null).limit(1).maybeSingle()
    : { data: null };
  if (revision !== routeRevision) return;
  if (!p || !ent) {
    render(back, h("div", { class: "card" },
      h("p", { style: "margin-top:0" }, "Этого пока нет в вашем кабинете. Послушать фрагмент и купить можно на сайте."),
      h("a", { class: "btn", href: STORE }, "К медитациям")));
    return;
  }
  const assets = (p.product_assets ?? []).filter((a) => !a.is_preview).sort((a, b) => a.sort - b.sort);
  if (protectedSlug(p.id) && !assets.some((a) => a.kind === "audio")) {
    assets.push({ kind: "audio", title: "Полная практика" });
  }
  render(
    back,
    h("div", { class: "card med" },
      p.cover_url ? h("img", { class: "product-cover", src: p.cover_url, alt: "" }) : null,
      h("h1", { class: p.cover_url ? "sr-only" : null }, p.title),
      p.subtitle ? h("p", { class: "muted" }, p.subtitle) : null,
      p.description ? h("p", {}, p.description) : null,
      ...assets.map((a) => track(a, p.id, user.id)),
    ),
  );
}

// Плеер: только прослушивание. Ссылка временная; если устарела, берём новую и продолжаем с того же места.
function track(asset, productId, userId) {
  const wrap = h("div", { class: "track" }, h("b", {}, asset.title));
  if (asset.kind === "audio") {
    const audio = h("audio", { controls: true, preload: "none", controlslist: "nodownload", oncontextmenu: (e) => e.preventDefault() });
    if (protectedSlug(productId)) {
      const status = h("div", { role: "status" });
      const retry = h("button", { type: "button", class: "link", hidden: true }, "Повторить");
      const player = ticketAudio(audio, {
        productId,
        getSession: async () => {
          const session = (await sb.auth.getSession()).data.session;
          return session?.user.id === userId ? session : null;
        },
        onError: (message) => { status.replaceChildren(notice(message, true)); retry.hidden = false; },
        onReady: () => { status.replaceChildren(); retry.hidden = true; },
      });
      retry.addEventListener("click", () => { retry.hidden = true; player.load().catch(() => {}); });
      mediaDisposers.add(() => player.dispose());
      wrap.append(audio, status, retry);
      player.load().catch(() => {});
      return wrap;
    }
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
let claimedFor = null;
let routeRevision = 0;
let shownFor; // для какого пользователя уже показан экран (undefined = ещё ничего)
async function route() {
  stopMedia();
  const revision = ++routeRevision;
  const { data: { session } } = await sb.auth.getSession();
  if (revision !== routeRevision) return;
  shownFor = session?.user.id ?? null;
  const logout = document.getElementById("logout");
  if (!session) { logout.hidden = true; const pending = readPendingLogin(); if (pending) { codeStep(pending.email); return; } loginView(); return; }
  logout.hidden = false;
  try {
    const { data: profile, error } = await sb.from("profiles").select("name").eq("id", session.user.id).single();
    if (revision !== routeRevision) return;
    if (error) throw error;
    const pending = readPendingLogin();
    const names = displayNames(session.user, profile);
    if (pending?.email === session.user.email?.toLowerCase() && pending.firstName && pending.lastName) {
      await saveNames(session.user, pending.firstName, pending.lastName);
      if (revision !== routeRevision) return;
      session.user.user_metadata = { ...session.user.user_metadata, first_name: pending.firstName, last_name: pending.lastName };
      clearPendingLogin();
    } else if (!names.first || !names.last) {
      completeProfileView(session.user, names); return;
    } else { clearPendingLogin(); }
  } catch {
    if (revision !== routeRevision) return;
    render(notice("Не удалось загрузить профиль. Обновите страницу.", true)); return;
  }
  if (revision !== routeRevision) return;
  if (params.get("reset") === "1" || params.get("view") === "password") { passwordView(); return; }
  if (params.get("club") === "join") { location.replace("/account/club/"); return; }
  let slug = params.get("product");
  if (claimedFor !== session.user.id) {
    claimedFor = session.user.id;
    await sb.rpc("claim_my_purchases");
    if (revision !== routeRevision) return;
    const free = await takePendingFree();
    if (free) { slug = free; history.replaceState(null, "", `?product=${free}`); }
  }
  try {
    const view = params.get("view");
    if (revision !== routeRevision) return;
    if (slug) await productView(session.user, slug, revision);
    else if (view === "history") await historyView(session.user, revision);
    else if (view === "profile") await profileView(session.user, revision);
    else await libraryView(session.user, revision);
  } catch (e) {
    if (revision !== routeRevision) return;
    console.error(e);
    render(notice("Не удалось загрузить кабинет. Обновите страницу.", true));
  }
}

document.getElementById("logout").addEventListener("click", async () => { ++routeRevision; stopMedia(); clearPendingLogin(); await sb.auth.signOut(); location.href = "./"; });
// Перерисовываем только если вошёл/вышел другой человек: supabase-js повторяет SIGNED_IN
// при возврате на вкладку, и без этой проверки форма профиля сбрасывалась бы во время ввода.
sb.auth.onAuthStateChange((event, session) => {
  if ((event === "SIGNED_IN" || event === "SIGNED_OUT") && shownFor !== undefined && (session?.user.id ?? null) !== shownFor) {
    ++routeRevision; stopMedia(); app.replaceChildren(); setTimeout(route, 0);
  }
});
rememberPendingFree();
route();

