// Витрина для сайта: описание, фрагмент, покупка. Полные версии здесь не отдаются:
// фрагменты лежат в публичном хранилище, полные открываются только в кабинете после покупки.
import { CONFIG } from "/account/config.js";
import { FIRST_PRACTICE, previewUrl, protectedSlug } from "../meditation-audio.js?v=20261228-sila-all-15";

const sb = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
const root = document.getElementById("olgalight-store");
const TYPE = root.dataset.type || "meditation";
const ACCOUNT = "/account/";
// Tribute transport and synthetic fulfillment are verified; first live order requires follow-up.
// This is a presentation gate, not a replacement for server-side payment validation.
const FIRST_PRACTICE_CHANNELS = Object.freeze({ stripe: true, tribute: true });
// Public SILA previews can be shown before the matching live checkout route is enabled.
const SILA_USD_READY = new Set([FIRST_PRACTICE, "267257b7-d6cd-48eb-a568-258e34fcc816","57eaedf7-18a3-47ac-8648-e05aadb71988","d043688a-095b-4888-aa93-075ee58e667c","c0f85936-9c91-4066-8790-d9236491f6b1","016e58a4-f37c-4c61-96ef-513bbd28535c","c44c2163-8970-4398-b2f0-28d3f16892f8", "0ec8453d-f960-4d45-8906-777144620068", "948ec23f-1bf9-4d01-bc00-7fd33006b5db", "b8c8d633-afad-4135-a141-4a327c76c8d7", "7356fabe-e899-4059-8dbf-1757b19966b7", "ff361ff6-7517-428f-8819-20790b3a9d31", "0f30046b-dcdc-4ab8-8274-9635a9903ec1", "7371576f-6484-4395-bde3-8801fda0a915", "5c52a9f4-6675-46b4-8c35-cd68202300e9"]);

// Same-origin versions of the six verified public covers already present in main.
const SILA_LOCAL_COVERS = new Map([["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/01-osoznavanie-tela.webp","/assets/meditations/sila/01-osoznavanie-tela.webp"],["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/02-vosstanovlenie.webp","/assets/meditations/sila/02-vosstanovlenie.webp"],["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/03-vozvrat-energii.webp","/assets/meditations/sila/03-vozvrat-energii.webp"],["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/04-osvobozhdenie-ot-strahov.webp","/assets/meditations/sila/04-osvobozhdenie-ot-strahov.webp"],["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/05-vnutrenniy-rebenok.webp","/assets/meditations/sila/05-vnutrenniy-rebenok.webp"],["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/06-sila-ulybki.webp","/assets/meditations/sila/06-sila-ulybki.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/08-rabota-s-obidoy.webp","/assets/meditations/sila/08-rabota-s-obidoy.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/09-rolevye-programmy.webp","/assets/meditations/sila/09-rolevye-programmy.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/10-proshchenie.webp","/assets/meditations/sila/10-proshchenie.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/11-blagodarnost.webp","/assets/meditations/sila/11-blagodarnost.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/12-derevo.webp","/assets/meditations/sila/12-derevo.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/13-lichnaya-sila.webp","/assets/meditations/sila/13-lichnaya-sila.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/14-pereprosmotr.webp","/assets/meditations/sila/14-pereprosmotr.webp"], ["https://raw.githubusercontent.com/olgalightclub/olgalightclub.github.io/6903abab12d338deb433b1da6617ec2ac78702eb/assets/meditations/sila/15-cel.webp","/assets/meditations/sila/15-cel.webp"]]);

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

function preview(asset, productId) {
  const audio = h("audio", { controls: true, preload: "none", controlslist: "nodownload", "aria-label": "Фрагмент практики", oncontextmenu: (e) => e.preventDefault() });
  const status = h("div", { role: "status" });
  const retry = h("button", { type: "button", class: "link", hidden: true }, "Повторить");
  const failed = () => {
    status.replaceChildren(h("p", { class: "notice error" }, "Не удалось загрузить фрагмент. Попробуйте ещё раз."));
    retry.hidden = false;
  };
  const load = async () => {
    retry.hidden = true;
    status.replaceChildren();
    try {
      let url = previewUrl(productId);
      if (!url) {
        const { data, error } = await sb.functions.invoke("get-asset-url", { body: { asset_id: asset.id } });
        if (error || !data?.url) throw new Error("preview_unavailable");
        url = data.url;
      }
      audio.src = url;
      audio.load();
    } catch { failed(); }
  };
  retry.addEventListener("click", load);
  audio.addEventListener("error", failed);
  load();
  return h("div", { class: "track" }, h("span", { class: "muted" }, "Фрагмент практики"), audio,
    h("p", { class: "muted" }, "Это ознакомительный фрагмент. Если вы слушали с закрытыми глазами, мягко вернитесь вниманием к телу и откройте глаза."), status, retry);
}

function actions(p, owned) {
  const row = h("div", { class: "row" });
  // The existing open practice stays accessible without account registration.
  if (p.is_free && p.title?.trim().toLocaleLowerCase("ru-RU") === "дыхание потоками") {
    row.append(h("a", { class: "btn", href: "/library/dyhanie-potokami/" }, "Слушать полностью"));
    return row;
  }
  if (owned) {
    row.append(h("a", { class: "btn", href: `${ACCOUNT}?product=${p.slug}` }, "Слушать в кабинете"));
    return row;
  }
  if (p.is_free) {
    row.append(h("a", { class: "btn", href: `${ACCOUNT}?get=${p.slug}` }, "Получить бесплатно"));
    return row;
  }
  const first = p.id === FIRST_PRACTICE;
  const shared = Boolean(protectedSlug(p.id));
  const enabled = (provider) => !first || FIRST_PRACTICE_CHANNELS[provider] === true;
  const stripeAvailable = (p.series !== "Я обретаю СИЛУ" || SILA_USD_READY.has(p.id)) && enabled("stripe") && (first ? p.stripe_price_id === null && p.price_usd_cents === 1500 : !!p.stripe_price_id && p.price_usd_cents != null);
  const tributeAvailable = enabled("tribute") && (first ? p.tribute_url === "https://web.tribute.tg/p/OGF" && p.price_rub === 1500 : p.tribute_url && p.price_rub != null && (p.series !== "Я обретаю СИЛУ" || Boolean(p.tribute_product_id)));
  if (stripeAvailable) {
    const status = h("div", { role: "status" });
    const b = h("button", { class: "btn", onclick: async () => {
      if (b.disabled) return;
      b.disabled = true;
      status.replaceChildren();
      try {
        // First-practice fulfillment is isolated from the legacy checkout route.
        // The dedicated backend also gates sales.
        const { data, error } = await sb.functions.invoke(shared ? "stripe-parents-live" : "create-checkout", { body: { slug: p.slug, back: location.pathname } });
        if (error) {
          let code;
          try { code = (await error.context.json()).error; } catch { /* no response body */ }
          if (shared && code === "already_owned") { location.href = `${ACCOUNT}?product=${encodeURIComponent(p.slug)}`; return; }
          throw new Error("checkout_unavailable");
        }
        if (data?.url) {
          if (shared) {
            const u = new URL(data.url);
            if (u.origin !== "https://checkout.stripe.com" || u.username || u.password) throw new Error("invalid_checkout_url");
          }
          location.href = data.url; return;
        }
        throw new Error("checkout_unavailable");
      } catch {
        b.disabled = false;
        status.replaceChildren(h("div", { class: "notice error" }, "Оплата сейчас недоступна, попробуйте позже."));
      }
    } }, shared ? `Оплатить ${usd(p.price_usd_cents)}` : `Купить ${usd(p.price_usd_cents)}`);
    row.append(b, status);
  }
  if (shared && !stripeAvailable && tributeAvailable && p.price_usd_cents != null) {
    row.append(h("button", { class: "btn secondary", type: "button", disabled: true }, `${usd(p.price_usd_cents)} — пока недоступно`));
  }
  if (tributeAvailable) {
    row.append(h("a", { class: "btn secondary", href: p.tribute_url, target: "_blank", rel: "noopener" },
      first ? `Оплатить ${p.price_rub.toLocaleString("ru-RU")} ₽` : `${p.price_rub.toLocaleString("ru-RU")} ₽ через Telegram`));
  }
  if (shared && stripeAvailable && !tributeAvailable && p.price_rub != null) {
    row.append(h("button", { class: "btn secondary", type: "button", disabled: true }, `${p.price_rub.toLocaleString("ru-RU")} ₽ — пока недоступно`));
  }
  if (shared && (stripeAvailable || tributeAvailable)) {
    const panelId = `payment-options-${p.slug}`;
    const panel = h("div", { id: panelId, hidden: true }, h("p", { class: "muted" }, "Выберите валюту оплаты"), row,
      tributeAvailable ? h("p", { class: "muted" }, "Для оплаты в рублях выберите Email в Tribute. После оплаты войдите в ", h("a", { href: `${ACCOUNT}?product=${encodeURIComponent(p.slug)}` }, "личный кабинет"), " с тем же email.") : null);
    const buy = h("button", { type: "button", class: "btn", "aria-expanded": "false", "aria-controls": panelId, onclick: () => {
      panel.hidden = !panel.hidden;
      buy.setAttribute("aria-expanded", String(!panel.hidden));
    } }, "Купить");
    return h("div", {}, h("div", { class: "row" }, buy), panel);
  }
  if (!row.children.length) row.append(h("span", { class: "muted" }, p.price_usd_cents != null ? `${usd(p.price_usd_cents)} · Скоро в продаже` : "Скоро в продаже"));
  return row;
}

async function main() {
  const { data: products, error } = await sb.from("products")
    .select("id, slug, title, subtitle, description, cover_url, type, is_free, price_usd_cents, price_rub, stripe_price_id, tribute_url, tribute_product_id, sort, series, product_assets(id, kind, is_preview, sort), product_bundle_items!product_bundle_items_bundle_id_fkey(sort, products!product_bundle_items_product_id_fkey(title))")
    .eq("status", "published").in("type", [TYPE, "bundle"]).order("sort");
  if (error) { root.replaceChildren(h("div", { class: "notice error" }, "Не удалось загрузить медитации. Обновите страницу.")); return; }

  // Если человек уже вошёл в кабинет на этом сайте, вместо «Купить» показываем «Слушать в кабинете».
  let owned = new Set();
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    const { data: ents } = await sb.from("entitlements").select("product_id").eq("user_id", session.user.id).is("revoked_at", null);
    owned = new Set((ents ?? []).map((e) => e.product_id));
  }

  if (!products.length) { root.replaceChildren(h("p", { class: "muted" }, "Медитации скоро появятся.")); return; }
  const card = (p) => {
    const pv = (p.product_assets ?? []).filter((a) => a.is_preview && a.kind === "audio").sort((a, b) => a.sort - b.sort)[0];
    const items = (p.product_bundle_items ?? []).sort((a, b) => a.sort - b.sort).map((i) => i.products?.title).filter(Boolean);
    return h("article", { class: "card med", id: p.slug },
      p.cover_url ? h("img", { class: "cover", src: SILA_LOCAL_COVERS.get(p.cover_url) ?? p.cover_url, alt: "", loading: "lazy" }) : null,
      h("div", { class: "med-body" },
        h("h3", { class: p.id === FIRST_PRACTICE && p.cover_url ? "sr-only" : "title" }, p.title),
        p.subtitle ? h("p", { class: "muted" }, p.subtitle) : null,
        p.description ? h("p", { class: "desc" }, p.description) : null,
        items.length ? h("p", {}, h("b", {}, "Входят: "), items.join(", ")) : null,
        (pv || previewUrl(p.id)) ? preview(pv, p.id) : null,
        actions(p, owned.has(p.id))));
  };
  // Группировка по сериям и темам («Сила» и т. п.); без серии — в конце, без заголовка.
  const open = products.filter((p) => p.is_free);
  const paid = products.filter((p) => !p.is_free);
  const series = [...new Set(paid.map((p) => p.series).filter(Boolean))];
  const loose = paid.filter((p) => !p.series);
  const grid = (items, extra = "") => h("div", { class: `store-grid ${extra}`.trim() }, items.map(card));
  root.replaceChildren(
    ...(new URLSearchParams(location.search).get("cancelled") === "1"
      ? [h("div", { class: "notice", role: "status" }, "Оплата не завершена. Вы можете вернуться к практике и попробовать ещё раз.")]
      : []),
    ...(open.length ? [h("h2", { class: "series" }, "В открытом доступе"), grid(open, "store-open")] : []),
    ...series.flatMap((name) => [h("h2", { class: "series" }, name), grid(paid.filter((p) => p.series === name))]),
    ...(loose.length ? [h("h2", { class: "series" }, "Отдельные практики"), grid(loose)] : []));
  // The library and the cancellation return link can target a card that is
  // rendered only after the published-products request has completed.
  const anchor = location.hash.slice(1);
  if (/^[a-z0-9-]+$/.test(anchor)) {
    const target = document.getElementById(anchor);
    if (target && root.contains(target)) target.scrollIntoView?.({ block: "start" });
  }
}
main();
