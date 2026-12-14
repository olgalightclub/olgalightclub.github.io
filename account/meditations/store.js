// Витрина для сайта: описание, фрагмент, покупка. Полные версии здесь не отдаются:
// фрагменты лежат в публичном хранилище, полные открываются только в кабинете после покупки.
import { CONFIG } from "/account/config.js";

const sb = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
const root = document.getElementById("olgalight-store");
const TYPE = root.dataset.type || "meditation";
const ACCOUNT = "/account/";

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const usd = (c) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;

function preview(asset) {
  const audio = h("audio", { controls: true, preload: "none", controlslist: "nodownload", oncontextmenu: (e) => e.preventDefault() });
  sb.functions.invoke("get-asset-url", { body: { asset_id: asset.id } })
    .then(({ data }) => { if (data?.url) audio.src = data.url; });
  return h("div", { class: "track" }, h("span", { class: "muted" }, "Фрагмент"), audio);
}

function actions(p, owned) {
  const row = h("div", { class: "row" });
  if (owned) {
    row.append(h("a", { class: "btn", href: `${ACCOUNT}?product=${p.slug}` }, "Слушать в кабинете"));
    return row;
  }
  if (p.is_free) {
    row.append(h("a", { class: "btn", href: `${ACCOUNT}?get=${p.slug}` }, "Получить бесплатно"));
    return row;
  }
  if (p.stripe_price_id && p.price_usd_cents != null) {
    const b = h("button", { class: "btn", onclick: async () => {
      b.disabled = true;
      const { data } = await sb.functions.invoke("create-checkout", { body: { slug: p.slug, back: location.pathname } });
      if (data?.url) { location.href = data.url; return; }
      b.disabled = false;
      row.append(h("div", { class: "notice error" }, "Оплата сейчас недоступна, попробуйте позже."));
    } }, `Купить ${usd(p.price_usd_cents)}`);
    row.append(b);
  }
  if (p.tribute_url && p.price_rub != null) {
    row.append(h("a", { class: "btn secondary", href: p.tribute_url, target: "_blank", rel: "noopener" },
      `${p.price_rub.toLocaleString("ru-RU")} ₽ через Telegram`));
  }
  if (!row.children.length) row.append(h("span", { class: "muted" }, "Скоро в продаже"));
  return row;
}

async function main() {
  const { data: products, error } = await sb.from("products")
    .select("id, slug, title, subtitle, description, cover_url, type, is_free, price_usd_cents, price_rub, stripe_price_id, tribute_url, sort, product_assets(id, kind, is_preview, sort)")
    .eq("status", "published").eq("type", TYPE).order("sort");
  if (error) { root.replaceChildren(h("div", { class: "notice error" }, "Не удалось загрузить медитации. Обновите страницу.")); return; }

  // Если человек уже вошёл в кабинет на этом сайте, вместо «Купить» показываем «Слушать в кабинете».
  let owned = new Set();
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    const { data: ents } = await sb.from("entitlements").select("product_id").is("revoked_at", null);
    owned = new Set((ents ?? []).map((e) => e.product_id));
  }

  if (!products.length) { root.replaceChildren(h("p", { class: "muted" }, "Медитации скоро появятся.")); return; }
  root.replaceChildren(...products.map((p) => {
    const pv = (p.product_assets ?? []).filter((a) => a.is_preview && a.kind === "audio").sort((a, b) => a.sort - b.sort)[0];
    return h("article", { class: "card med", id: p.slug },
      p.cover_url ? h("img", { class: "cover", src: p.cover_url, alt: "", loading: "lazy" }) : null,
      h("h2", { style: "margin-top:0" }, p.title),
      p.subtitle ? h("p", { class: "muted" }, p.subtitle) : null,
      p.description ? h("p", { class: "desc" }, p.description) : null,
      pv ? preview(pv) : null,
      actions(p, owned.has(p.id)));
  }));
}
main();
