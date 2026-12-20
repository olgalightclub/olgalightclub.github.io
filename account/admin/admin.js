// Админ-панель: продукты, файлы, цены, публикация, ручной доступ. Без сборки.
// Права проверяет база (RLS и функции is_admin): эта страница лишь удобная форма.
import { CONFIG } from "/account/config.js";

const sb = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
const app = document.getElementById("app");
const params = new URLSearchParams(location.search);

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "value") el.value = v;
    else if (k === "checked") el.checked = !!v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const render = (...n) => app.replaceChildren(...n.flat().filter(Boolean));
const notice = (t, err) => h("div", { class: "notice" + (err ? " error" : "") }, t);
const TYPES = { meditation: "Медитация", course: "Курс", program: "Программа", bundle: "Комплект", video: "Видео", material: "Материал" };
const STATUS = { draft: "Черновик", published: "Опубликован", archived: "В архиве" };

const TR = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"ts",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya" };
const slugify = (s) => s.toLowerCase().split("").map((c) => TR[c] ?? c).join("")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const fileExt = (f) => (f.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "bin").toLowerCase();

// Длительность аудио считаем прямо в браузере, до загрузки.
const audioDuration = (file) => new Promise((resolve) => {
  const a = new Audio(); const url = URL.createObjectURL(file);
  a.preload = "metadata"; a.src = url;
  a.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(Number.isFinite(a.duration) ? Math.round(a.duration) : null); };
  a.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
});

// ---------- вход и проверка роли ----------
async function guard() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    render(h("h1", {}, "Админ-панель"), h("p", {}, "Сначала войдите в ", h("a", { href: "/account/" }, "кабинет"), ", потом вернитесь сюда."));
    return null;
  }
  const { data: me } = await sb.from("profiles").select("role, email").eq("id", session.user.id).single();
  if (me?.role !== "admin") {
    render(h("h1", {}, "Админ-панель"), notice(`У аккаунта ${session.user.email} нет прав администратора.`, true));
    return null;
  }
  return session.user;
}

// ---------- список продуктов ----------
async function listView() {
  const { data: products, error } = await sb.from("products")
    .select("id, slug, title, type, series, status, is_free, price_usd_cents, price_rub, sort, product_assets(id, is_preview)")
    .order("sort").order("created_at");
  if (error) { render(notice("Не удалось загрузить продукты.", true)); return; }
  const price = (p) => p.is_free ? "бесплатно" : [
    p.price_usd_cents != null ? `$${(p.price_usd_cents / 100).toFixed(p.price_usd_cents % 100 ? 2 : 0)}` : null,
    p.price_rub != null ? `${p.price_rub} ₽` : null].filter(Boolean).join(" / ") || "без цены";
  render(
    h("h1", {}, "Продукты"),
    h("div", { class: "row" }, h("a", { class: "btn", href: "?edit=new" }, "+ Новый продукт")),
    h("div", { class: "card" }, products.length ? products.map((p) => h("div", { class: "track admin-row" },
      h("a", { href: `?edit=${p.id}` }, h("b", {}, p.title)),
      h("span", { class: `badge ${p.status}` }, STATUS[p.status]),
      h("div", { class: "muted" }, [TYPES[p.type], p.series, price(p),
        `файлов: ${(p.product_assets ?? []).filter((a) => !a.is_preview).length}, фрагментов: ${(p.product_assets ?? []).filter((a) => a.is_preview).length}`]
        .filter(Boolean).join(" · ")))) : h("p", { class: "empty" }, "Продуктов пока нет.")),
  );
}

// ---------- карточка продукта ----------
async function editView(id) {
  const isNew = id === "new";
  const [{ data: p }, { data: all }] = await Promise.all([
    isNew ? { data: { type: "meditation", status: "draft", sort: 0 } }
      : sb.from("products").select("*, product_assets(*), product_bundle_items!product_bundle_items_bundle_id_fkey(product_id)").eq("id", id).single(),
    sb.from("products").select("id, title, type").neq("type", "bundle").order("sort"),
  ]);
  if (!p) { render(notice("Продукт не найден.", true)); return; }

  const f = {};
  const field = (key, label, el, hint) => { f[key] = el; return h("div", {}, h("label", { for: key }, label), el, hint ? h("p", { class: "muted hint" }, hint) : null); };
  const input = (key, value, attrs = {}) => h("input", { type: "text", id: key, value: value ?? "", ...attrs });
  const select = (key, value, options) => h("select", { id: key }, Object.entries(options).map(([v, t]) => h("option", { value: v, selected: v === value }, t)));

  const status = h("div");
  const coverPreview = h("div", {}, p.cover_url ? h("img", { src: p.cover_url, alt: "", class: "admin-cover" }) : null);
  let coverUrl = p.cover_url ?? null;
  const coverInput = h("input", { type: "file", accept: "image/*", onchange: async () => {
    const file = coverInput.files[0]; if (!file) return;
    const slug = f.slug.value || slugify(f.title.value) || "cover";
    const path = `covers/${slug}-${Date.now()}.${fileExt(file)}`;
    status.replaceChildren(notice("Загружаю обложку…"));
    const { error } = await sb.storage.from("previews").upload(path, file, { contentType: file.type, upsert: true });
    if (error) { status.replaceChildren(notice("Обложка не загрузилась: " + error.message, true)); return; }
    coverUrl = sb.storage.from("previews").getPublicUrl(path).data.publicUrl;
    coverPreview.replaceChildren(h("img", { src: coverUrl, alt: "", class: "admin-cover" }));
    status.replaceChildren(notice("Обложка загружена. Не забудьте сохранить."));
  } });

  const bundleBox = h("div", { class: "bundle-box" });
  const inBundle = new Set((p.product_bundle_items ?? []).map((i) => i.product_id));
  const drawBundle = () => bundleBox.replaceChildren(f.type.value !== "bundle" ? "" : h("div", {},
    h("label", {}, "Что входит в комплект"),
    (all ?? []).filter((x) => x.id !== p.id).map((x) => h("label", { class: "check" },
      h("input", { type: "checkbox", value: x.id, checked: inBundle.has(x.id), onchange: (e) => e.target.checked ? inBundle.add(x.id) : inBundle.delete(x.id) }),
      ` ${x.title}`))));

  const form = h("form", { class: "card", onsubmit: async (e) => {
    e.preventDefault();
    const usd = f.price_usd.value.trim().replace(",", ".");
    const rub = f.price_rub.value.trim().replace(/\s/g, "");
    const row = {
      title: f.title.value.trim(),
      slug: (f.slug.value.trim() || slugify(f.title.value)).toLowerCase(),
      subtitle: f.subtitle.value.trim() || null,
      description: f.description.value.trim() || null,
      type: f.type.value, series: f.series.value.trim() || null,
      is_free: f.is_free.checked,
      price_usd_cents: f.is_free.checked || !usd ? null : Math.round(parseFloat(usd) * 100),
      price_rub: f.is_free.checked || !rub ? null : parseInt(rub, 10),
      stripe_price_id: f.stripe_price_id.value.trim() || null,
      tribute_url: f.tribute_url.value.trim() || null,
      tribute_product_id: f.tribute_product_id.value.trim() || null,
      status: f.status.value, sort: parseInt(f.sort.value || "0", 10), cover_url: coverUrl,
    };
    if (!row.title) { status.replaceChildren(notice("Нужно название.", true)); return; }
    if (!/^[a-z0-9-]+$/.test(row.slug)) { status.replaceChildren(notice("Адрес (slug): только латиница, цифры и дефис.", true)); return; }
    if ((usd && Number.isNaN(row.price_usd_cents)) || (rub && Number.isNaN(row.price_rub))) { status.replaceChildren(notice("Цена должна быть числом.", true)); return; }
    const q = isNew ? sb.from("products").insert(row).select("id").single() : sb.from("products").update(row).eq("id", p.id).select("id").single();
    const { data: saved, error } = await q;
    if (error) { status.replaceChildren(notice(error.code === "23505" ? "Такой адрес (slug) уже занят." : "Не сохранилось: " + error.message, true)); return; }
    if (row.type === "bundle") {
      await sb.from("product_bundle_items").delete().eq("bundle_id", saved.id);
      if (inBundle.size) await sb.from("product_bundle_items").insert([...inBundle].map((pid, i) => ({ bundle_id: saved.id, product_id: pid, sort: i })));
    }
    if (isNew) { location.search = `?edit=${saved.id}`; return; }
    status.replaceChildren(notice("Сохранено."));
  } },
    field("title", "Название", input("title", p.title, { required: true })),
    field("slug", "Адрес (slug)", input("slug", p.slug, { placeholder: "заполнится из названия" }), "Латиница и дефис, например sila-korni. Лучше не менять после публикации."),
    field("subtitle", "Подзаголовок", input("subtitle", p.subtitle, { placeholder: "например, 12 минут" })),
    field("description", "Описание", h("textarea", { id: "description", rows: "6", value: p.description ?? "" })),
    h("div", { class: "cols" },
      field("type", "Тип", select("type", p.type, TYPES)),
      field("series", "Серия / тема", input("series", p.series, { placeholder: "например, Сила" })),
      field("status", "Статус", select("status", p.status, STATUS)),
      field("sort", "Порядок", input("sort", String(p.sort ?? 0), { inputmode: "numeric" }))),
    h("label", { class: "check" }, (f.is_free = h("input", { type: "checkbox", id: "is_free", checked: p.is_free })), " Бесплатно (кнопка «Получить бесплатно»)"),
    h("div", { class: "cols" },
      field("price_usd", "Цена, $", input("price_usd", p.price_usd_cents != null ? String(p.price_usd_cents / 100) : "", { inputmode: "decimal" })),
      field("price_rub", "Цена, ₽", input("price_rub", p.price_rub != null ? String(p.price_rub) : "", { inputmode: "numeric" }))),
    field("stripe_price_id", "Stripe: ID цены", input("stripe_price_id", p.stripe_price_id, { placeholder: "price_…" }), "Из Stripe → Product catalog → цена. Без него кнопки оплаты в $ нет."),
    h("div", { class: "cols" },
      field("tribute_url", "Tribute: ссылка на оплату", input("tribute_url", p.tribute_url, { placeholder: "https://web.tribute.tg/p/…" })),
      field("tribute_product_id", "Tribute: ID товара", input("tribute_product_id", p.tribute_product_id))),
    h("label", {}, "Обложка"), coverPreview, coverInput,
    bundleBox,
    h("div", { class: "row" }, h("button", { class: "btn", type: "submit" }, isNew ? "Создать" : "Сохранить"),
      h("a", { href: "?" }, "← Все продукты")),
    status,
  );
  f.type.addEventListener("change", drawBundle);
  drawBundle();

  render(h("h1", {}, isNew ? "Новый продукт" : p.title), form, isNew ? h("p", { class: "muted" }, "Файлы можно добавить после создания.") : filesBlock(p));
}

// ---------- файлы продукта ----------
function filesBlock(p) {
  const list = h("div");
  const status = h("div");
  const draw = async () => {
    const { data: assets } = await sb.from("product_assets").select("*").eq("product_id", p.id).order("sort");
    list.replaceChildren(...(assets ?? []).map((a) => h("div", { class: "track admin-row" },
      h("b", {}, a.title), h("span", { class: "badge" + (a.is_preview ? " published" : "") }, a.is_preview ? "фрагмент, открыт всем" : "полная, после покупки"),
      h("div", { class: "muted" }, [a.kind, a.duration_sec ? `${Math.floor(a.duration_sec / 60)}:${String(a.duration_sec % 60).padStart(2, "0")}` : null, a.storage_path].filter(Boolean).join(" · ")),
      h("button", { class: "link danger", type: "button", onclick: async () => {
        if (!window.confirm(`Удалить файл «${a.title}»?`)) return;
        await sb.storage.from(a.is_preview ? "previews" : "products").remove([a.storage_path]);
        await sb.from("product_assets").delete().eq("id", a.id);
        draw();
      } }, "Удалить"))));
    if (!assets?.length) list.replaceChildren(h("p", { class: "empty" }, "Файлов пока нет."));
  };

  const title = h("input", { type: "text", id: "asset-title", placeholder: "например, Полная медитация" });
  const preview = h("input", { type: "checkbox", id: "asset-preview" });
  const file = h("input", { type: "file", accept: "audio/*,application/pdf,video/*" });
  const btn = h("button", { class: "btn", type: "submit" }, "Загрузить");
  const form = h("form", { onsubmit: async (e) => {
    e.preventDefault();
    const fl = file.files[0]; if (!fl) { status.replaceChildren(notice("Выберите файл.", true)); return; }
    if (fl.size > 50 * 1024 * 1024) { status.replaceChildren(notice("Файл больше 50 МБ: на тестовом тарифе так нельзя. Сожмите MP3 (128–192 кбит/с).", true)); return; }
    btn.disabled = true; status.replaceChildren(notice("Загружаю… не закрывайте страницу."));
    const kind = fl.type.startsWith("audio") ? "audio" : fl.type === "application/pdf" ? "pdf" : fl.type.startsWith("video") ? "video" : "link";
    const bucket = preview.checked ? "previews" : "products";
    const path = `${p.slug}/${Date.now()}-${slugify(fl.name.replace(/\.[^.]+$/, "")) || "file"}.${fileExt(fl)}`;
    const duration = kind === "audio" || kind === "video" ? await audioDuration(fl) : null;
    const { error } = await sb.storage.from(bucket).upload(path, fl, { contentType: fl.type || undefined });
    if (error) { btn.disabled = false; status.replaceChildren(notice("Не загрузилось: " + error.message, true)); return; }
    const { count } = await sb.from("product_assets").select("id", { count: "exact", head: true }).eq("product_id", p.id);
    const { error: e2 } = await sb.from("product_assets").insert({
      product_id: p.id, kind, title: title.value.trim() || (preview.checked ? "Фрагмент" : "Полная запись"),
      storage_path: path, is_preview: preview.checked, duration_sec: duration, sort: count ?? 0,
    });
    btn.disabled = false;
    if (e2) { status.replaceChildren(notice("Файл загружен, но не записан: " + e2.message, true)); return; }
    title.value = ""; file.value = ""; preview.checked = false;
    status.replaceChildren(notice("Готово."));
    draw();
  } },
    h("label", { for: "asset-title" }, "Название файла"), title,
    h("label", { class: "check" }, preview, " Это бесплатный фрагмент (слышат все на витрине)"),
    h("div", { class: "row" }, file, btn));
  draw();
  return h("div", { class: "card" }, h("h2", { style: "margin-top:0" }, "Файлы"),
    h("p", { class: "muted" }, "Полные записи хранятся закрыто и открываются только купившим. Скачать их нельзя."),
    list, form, status);
}

// ---------- доступ ----------
async function accessView() {
  const [{ data: products }, { data: rows }] = await Promise.all([
    sb.from("products").select("id, title").order("sort"),
    sb.from("purchases").select("id, created_at, provider, email, amount, currency, status, note, user_id, products(title)")
      .order("created_at", { ascending: false }).limit(200),
  ]);
  const email = h("input", { type: "email", id: "grant-email", required: true, placeholder: "человек@почта.com" });
  const product = h("select", { id: "grant-product" }, (products ?? []).map((p) => h("option", { value: p.id }, p.title)));
  const note = h("input", { type: "text", id: "grant-note", placeholder: "например, подарок участнице марафона" });
  const status = h("div");
  const PROVIDER = { stripe: "Stripe", tribute: "Tribute", manual: "вручную", free: "бесплатно", acuity: "Acuity" };
  render(
    h("h1", {}, "Доступ"),
    h("form", { class: "card", onsubmit: async (e) => {
      e.preventDefault();
      const { error } = await sb.rpc("admin_grant", { p_email: email.value, p_product: product.value, p_note: note.value.trim() || null });
      if (error) { status.replaceChildren(notice(error.message === "bad_email" ? "Проверьте email." : "Не получилось: " + error.message, true)); return; }
      status.replaceChildren(notice("Доступ выдан. Если человек ещё не входил, продукт появится после первого входа."));
      setTimeout(accessView, 1200);
    } },
      h("h2", { style: "margin-top:0" }, "Выдать доступ вручную"),
      h("label", { for: "grant-email" }, "Email"), email,
      h("label", { for: "grant-product" }, "Продукт"), product,
      h("label", { for: "grant-note" }, "Заметка (видна только вам)"), note,
      h("div", { class: "row" }, h("button", { class: "btn", type: "submit" }, "Выдать")), status),
    h("h2", {}, "Покупки и выдачи"),
    h("div", { class: "card" }, (rows ?? []).length ? rows.map((r) => h("div", { class: "track admin-row" },
      h("b", {}, r.products?.title ?? "?"), h("span", { class: "badge" + (r.status === "paid" ? " published" : "") }, r.status === "paid" ? "активно" : "возврат/закрыто"),
      h("div", { class: "muted" }, [new Date(r.created_at).toLocaleString("ru-RU"), r.email ?? (r.user_id ? "по Telegram" : ""), PROVIDER[r.provider] ?? r.provider,
        r.currency === "usd" ? `$${(r.amount / 100).toFixed(2)}` : r.currency === "rub" ? `${r.amount} ₽` : null,
        r.user_id ? null : "ещё не входил", r.note].filter(Boolean).join(" · ")),
      r.status === "paid" ? h("button", { class: "link danger", type: "button", onclick: async () => {
        if (!window.confirm("Закрыть доступ по этой записи? Деньги этим не возвращаются: возврат делается в Stripe или Tribute.")) return;
        const { error } = await sb.rpc("admin_revoke", { p_purchase: r.id });
        if (!error) accessView();
      } }, "Закрыть доступ") : null)) : h("p", { class: "empty" }, "Пока пусто.")),
  );
}


async function clubAccessView() {
  const [{ data: memberships, error: loadError }, { data: people }] = await Promise.all([
    sb.from("club_memberships").select("id,user_id,starts_at,ends_at,revoked_at,source").order("created_at", { ascending: false }).limit(100),
    sb.from("profiles").select("id,email,name").order("created_at", { ascending: false }).limit(300),
  ]);
  if (loadError) { render(notice("Не удалось загрузить клубный доступ: " + loadError.message, true)); return; }
  const byId = new Map((people ?? []).map((p) => [p.id, p]));
  const email = h("input", { type: "email", id: "club-email", required: true, placeholder: "email участника" });
  const until = h("input", { type: "date", id: "club-until", required: true });
  const source = h("input", { type: "text", id: "club-source", value: "Mighty", maxlength: "80" });
  const status = h("div", { role: "status" });
  const btn = h("button", { class: "btn", type: "submit" }, "Открыть клуб");
  const active = (m) => !m.revoked_at && new Date(m.starts_at) <= new Date() && (!m.ends_at || new Date(m.ends_at) > new Date());
  const rows = (memberships ?? []).map((m) => {
    const p = byId.get(m.user_id);
    return h("div", { class: "track admin-row" },
      h("b", {}, p?.name || p?.email || m.user_id),
      h("span", { class: "badge" + (active(m) ? " published" : "") }, active(m) ? "активно" : "закрыто"),
      h("div", { class: "muted" }, [p?.email, m.source, m.ends_at ? "до " + new Date(m.ends_at).toLocaleDateString("ru-RU") : "без срока"].filter(Boolean).join(" · ")),
      active(m) ? h("button", { class: "link danger", type: "button", onclick: async () => {
        if (!confirm("Завершить участие в клубе? Разовые покупки сохранятся.")) return;
        const { error } = await sb.from("club_memberships").update({ revoked_at: new Date().toISOString() }).eq("id", m.id);
        if (error) { status.replaceChildren(notice("Не получилось закрыть доступ: " + error.message, true)); return; }
        clubAccessView();
      } }, "Завершить") : null);
  });
  render(h("h1", {}, "Участие в Light Star Club"),
    h("p", { class: "muted" }, "Клубное участие отдельно от купленных медитаций и курсов. Сейчас можно выдать доступ тем, кто уже входил в кабинет."),
    h("form", { class: "card", onsubmit: async (e) => {
      e.preventDefault(); if (btn.disabled) return;
      btn.disabled = true;
      try {
        const person = (people ?? []).find((p) => p.email?.toLowerCase() === email.value.trim().toLowerCase());
        if (!person) { status.replaceChildren(notice("Этот человек ещё не входил в кабинет. Сначала пригласите его войти по email-коду.", true)); return; }
        const endsAt = new Date(until.value + "T23:59:59").toISOString();
        if (new Date(endsAt) <= new Date()) { status.replaceChildren(notice("Выберите будущую дату окончания.", true)); return; }
        const { error } = await sb.from("club_memberships").insert({ user_id: person.id, ends_at: endsAt, source: source.value.trim() || "manual" });
        if (error) throw error;
        clubAccessView();
      } catch (err) { status.replaceChildren(notice("Не получилось выдать доступ: " + err.message, true)); }
      finally { btn.disabled = false; }
    } },
      h("h2", { style: "margin-top:0" }, "Выдать участие"),
      h("label", { for: "club-email" }, "Email участника"), email,
      h("label", { for: "club-until" }, "Доступ до конца дня"), until,
      h("label", { for: "club-source" }, "Источник"), source,
      h("div", { class: "row" }, btn), status),
    h("h2", {}, "Участники"),
    h("div", { class: "card" }, rows.length ? rows : h("p", { class: "empty" }, "Пока никто не добавлен.")));
}


async function clubItemsView() {
  const { data: items, error: loadError } = await sb.from("club_items").select("id,slug,title,kind,summary,body,status,sort").order("sort").order("created_at");
  if (loadError) { render(notice("Не удалось загрузить библиотеку: " + loadError.message, true)); return; }
  const title = h("input", { type: "text", required: true, maxlength: "160", id: "club-title" });
  const slug = h("input", { type: "text", placeholder: "адрес из названия", maxlength: "80", id: "club-slug" });
  const kind = h("select", { id: "club-kind" }, Object.entries({
    article: "Статья", practice: "Практика", lesson: "Урок",
    book: "Книжный клуб", announcement: "Анонс"
  }).map(([v, t]) => h("option", { value: v }, t)));
  const summary = h("textarea", { id: "club-summary", rows: "2", maxlength: "500" });
  const body = h("textarea", { id: "club-body", rows: "12" });
  const status = h("div", { role: "status" });
  const selected = h("input", { type: "hidden" });
  const save = h("button", { type: "submit", class: "btn" }, "Сохранить черновик");
  const reset = () => { selected.value = ""; title.value = slug.value = summary.value = body.value = ""; kind.value = "article"; save.textContent = "Сохранить черновик"; };
  const rows = (items ?? []).map((item) => h("div", { class: "track admin-row" },
    h("b", {}, item.title),
    h("span", { class: "badge" + (item.status === "published" ? " published" : "") }, STATUS[item.status]),
    h("div", { class: "muted" }, [item.kind, item.slug].join(" · ")),
    h("button", { type: "button", class: "link", onclick: () => {
      selected.value = item.id; title.value = item.title; slug.value = item.slug;
      kind.value = item.kind; summary.value = item.summary ?? ""; body.value = item.body ?? "";
      save.textContent = "Сохранить изменения"; scrollTo(0, 0);
    } }, "Редактировать"),
    h("button", { type: "button", class: "link", onclick: async () => {
      const next = item.status === "published" ? "draft" : "published";
      if (next === "published" && !confirm("Опубликовать для действующих участников клуба?")) return;
      const { error } = await sb.from("club_items").update({ status: next }).eq("id", item.id);
      if (error) status.replaceChildren(notice("Не получилось изменить статус: " + error.message, true));
      else clubItemsView();
    } }, item.status === "published" ? "Снять с публикации" : "Опубликовать")));
  render(h("h1", {}, "Клубная библиотека"),
    h("p", { class: "muted" }, "Статьи и материалы видят только участники с действующим клубным доступом. Черновики видны только администратору."),
    h("form", { class: "card", onsubmit: async (e) => {
      e.preventDefault(); if (save.disabled) return;
      const row = { title: title.value.trim(), slug: (slug.value.trim() || slugify(title.value)).toLowerCase(),
        kind: kind.value, summary: summary.value.trim() || null, body: body.value.trim() || null };
      if (!/^[a-z0-9-]+$/.test(row.slug)) { status.replaceChildren(notice("Адрес: латиница, цифры и дефис.", true)); return; }
      save.disabled = true;
      try {
        const q = selected.value ? sb.from("club_items").update(row).eq("id", selected.value) :
          sb.from("club_items").insert({ ...row, status: "draft" });
        const { error } = await q;
        if (error) throw error;
        clubItemsView();
      } catch (err) { status.replaceChildren(notice("Не сохранилось: " + err.message, true)); }
      finally { save.disabled = false; }
    } },
      h("h2", { style: "margin-top:0" }, "Материал"),
      h("label", { for: "club-title" }, "Название"), title,
      h("label", { for: "club-slug" }, "Адрес"), slug,
      h("label", { for: "club-kind" }, "Тип"), kind,
      h("label", { for: "club-summary" }, "Короткое описание"), summary,
      h("label", { for: "club-body" }, "Текст"), body,
      h("div", { class: "row" }, save, h("button", { type: "button", class: "link", onclick: reset }, "Новый материал")), status),
    h("h2", {}, "Материалы"),
    h("div", { class: "card" }, rows.length ? rows : h("p", { class: "empty" }, "Пока пусто.")));
}

async function main() {
  if (!(await guard())) return;
  const edit = params.get("edit");
  if (edit) await editView(edit);
  else if (params.get("view") === "access") await accessView();
  else if (params.get("view") === "club") await clubAccessView();
  else if (params.get("view") === "club-items") await clubItemsView();
  else await listView();
}
main().catch((e) => { console.error(e); render(notice("Ошибка админ-панели. Обновите страницу.", true)); });
