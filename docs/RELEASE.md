# Light Life Codes — first working release

Prepared: 9 December 2026. Branch: light-life-codes-v1.

## Delivered
Home, ten code pages and directory, My Codes local save/remove, author, library, team, community; preserved full original Magic Camp at /magic-camp/; unchanged Tarot landing, privacy page, analytics consent and domain CNAME; original payment/registration links and Mailchimp form contract.

## Verification
- scripts/check-site.py: 20 HTML pages; all local links/anchors; original external hrefs; baseline SHA256 of protected files; historical root anchors passed.
- Browser checks: 390px and 1440px; new page layout, mobile menu, code add/remove, route response, no JS errors passed.
- Analytics: reject loads no GA script; accept queues G-J9XCBEVC17 once; accepted choice persists across reload. Remote GA was intercepted in tests. Real analytics ingestion and purchases were not tested.
- Existing /tarotschool-model/ has pre-existing horizontal overflow at 390px. Original file is unchanged. This is an explicit known issue, not a passed mobile check.
- Production forms and payment pages were not submitted and no purchases were made.

## Open items
Full original UTM for Facebook / Telegram / «Мировые подруги», exact existing analytics cabinet and full original multi-assistant discussions could not be recovered by the available search: it returns shortened URLs. No UTM values were invented or replaced. Registry in Notion marks these rows unresolved.
V1 contains Russian content, channel links rather than an automatic YouTube feed, and local saved selections rather than an authenticated account. Next.js/hosting migration and full English content are not part of this release.
«Выдыхай» standalone landing is excluded as requested.

## Deployment and rollback
Merge this branch into the existing Pages source main without changing Pages settings, DNS or CNAME. Verify https://olgalightclub.com and the Tarot landing after the Pages deployment completes. Keep the original baseline ea044c26e961e2b36b488ea721d5575917498abe. If deployment causes a regression, revert the merge commit; do not delete historical route files.


## Marina lessons and reference, 12 December 2026

Imported the supplied reference catalogue and 78 images without redesigning the interface. Archive SHA256: 641a3bd751c6819c03f38bed50ef098f1f88bac23e442b76af302dbada98b23e. Added /marina-lessons/ with click-to-load YouTube G43dlH_JK30, reference link before the lesson, and next session 19 December 19:00 Moscow. Removed English duplicate paragraphs from Marina's profile as requested. Existing sales URL and consent code preserved. No paid recordings or private access URLs published. Rollback: 98c864e.

## 14 December 2026: hidden test page of the personal account (/account/)
Approved by Olga on 14.12.2026 as a hidden test page. Not linked from any page, not in sitemap, `noindex`.
Connects to the TEST Supabase project `olgalight-test` only (publishable key, access limited by RLS). No secret keys in this repository.
Source of truth and server code: private repository olgalightclub/olgalight-cabinet.
Verified: scripts/check-site.py PASS (29 pages); /account/ renders at 390 px without JS errors or overflow.
Known: scripts/check-browser.cjs fails on main as well (strict `nav` locator matches 2 elements); not caused by this change.
Not verified from here: live login emails, Stripe/Tribute payments, Telegram login (bot domain not set yet).
Rollback: delete the `account/` folder.

## 14 December 2026: account rework after Olga's review
The cabinet (/account/) now shows only products the person bought or took for free (meditations, courses, programs), kept permanently; no catalogue or previews inside it.
Added hidden test storefront /account/meditations/ (noindex, not linked): description, preview fragment, buy buttons ($ Stripe, RUB Tribute) or "get for free". It is a block that can later be placed into the real meditations section of the site.
Telegram login hidden (`telegramEnabled: false`) until the bot domain and token are configured.
Still TEST Supabase project only; no secret keys in this repository. Server side: olgalightclub/olgalight-cabinet commit 3446a4f.
Verified locally: Chrome 390 px end-to-end (storefront, free gift via login, cabinet shows only owned items, foreign product blocked, player). scripts/check-site.py PASS (30 pages).
Rollback: revert this merge.

## 14 December 2026: account sections per agreed layout (hidden test)
/account/ now always shows three sections: «Мои медитации», «Мои курсы», «Мои коды» (empty ones show a calm note), plus «История покупок» and «Мой профиль». /account/meditations/ groups products by series and shows bundles with their contents.
Visual design stays with ChatGPT per the task card; this change is structure and data only.
Still TEST Supabase project; no secrets here. Server side: olgalightclub/olgalight-cabinet commit 2597200.
Verified: local Chrome end-to-end test (390 px) passed twice; scripts/check-site.py PASS.
Rollback: revert this merge.

## 14 December 2026: admin panel for the hidden test cabinet
Added /account/admin/ (noindex, not linked except for admins inside the cabinet). Works only for accounts with role admin; access is enforced by the database (RLS and is_admin), not by the page.
Products, prices, series, bundles, covers, audio upload (full recordings to the private bucket, previews to the public one), publishing, manual access grant/revoke with audit log.
Still TEST Supabase project; no secrets here. Server side: olgalightclub/olgalight-cabinet commit 7222e4e.
Verified: local Chrome end-to-end tests (cabinet and admin) passed; scripts/check-site.py PASS.
Rollback: revert this merge.


## Open access: Flowing Breath

Catalog /library/ and full practice /library/dyhanie-potokami/ with approved copy, cover and 11-minute audio. No registration or payment. Homepage entry and sitemap updated. Base/rollback b16edd9336342b8fb1813f2e259d7fcfcae1fc76. Existing external routes preserved. Consent test passed; two pre-existing protected hash mismatches remain unchanged. Local browser unavailable; production playback and layout verification follows deployment.


## Sender subscription migration, 15 December 2026
Published Sender form azmp98 replaces both homepage Mailchimp positions. One shared embed preserves entered values while moving between invitation and inline slot. Hosted-form fallback provided. Privacy updated for Sender and historical Mailchimp records. Rollback: 515dd1c664613489206c90040afb9bb5d067ed5b. Consent unit checks passed; site checks retain a pre-existing analytics-consent hash mismatch. Local browser unavailable; production UI checked after release. No test subscription submitted. Meditations and account deferred.


## 18 December 2026: cabinet email-entry repair

User-authorised test entry update: persist the pending email OTP step across returns from mail, collect/display profile names, apply the reviewed milk/white cabinet styling and offer optional updates via the existing subscription form. No payment activation, schema or access-policy changes. Verification and acceptance limits are in MEDITATION-STORE-CABINET-UI.md. Rollback: revert the cabinet UI/auth PR merge; pre-change main 3ea3ee1b65a835d6ec9a61fa215bf4b66a0d3117.


## 19 December 2026: two selected archive videos
Added two public Olga Light YouTube videos at the beginning of the existing homepage video carousel, on both / and /en/: PawEPd4Hj-Q and 7BtPD2awkZE. Existing three videos retained. Original YouTube thumbnails load lazily; links open YouTube in a new tab. English page labels the recordings as Russian.
Validation: verified YouTube identity/public availability; exact insertion-only comparison confirms all prior HTML/scripts/links are preserved. Standard local checks were attempted: check-site.py cannot validate the incomplete historical local checkout (missing newer production routes); check-browser.cjs cannot launch the missing Chromium binary. Production browser verification follows deployment. No transactions or signup submissions performed.
Rollback: revert this PR; base cb4e9a5aacaa95a252361cc8e0eceb86479522a9.

## 19 December 2026: open morning practice from «Выдыхай»

Added /library/vydykhay-morning/ and a second open-access catalog card; the existing native morning MP3 (205.68 seconds) and original ritual illustration are reused without re-upload. YouTube PFelKbfGuvc is available as an alternative. The original landing morning ritual now links to the practice, with a reciprocal link back to the daily rituals. No checkout, existing program text, existing practice, consent, or domain changes. Sitemap expanded.
Validation: source tree matched current main; local HTTP route/anchor/asset checks, MP3 duration, unchanged protected files and sitemap parsing passed. The repository's check-site.py retains its documented pre-existing consent hash mismatch; check-browser.cjs cannot start because the Chromium executable is unavailable in this environment. Live playback and visual verification follow deployment.
Rollback: revert the release merge; base de0abe4f0d26a3be1a58145a6748f2a3d45da479.

## 19 December 2026: compact uniform meditation cards

Olga requested smaller, equal practice windows and clear separation. Converted the open catalog to a scalable grid of equal-height cards with consistent 176px cover slots (148px on narrow screens), 24px gaps (20px mobile), and aligned actions. Both detail pages now use a compact 240×160px cover (192×128px mobile). Existing artwork is contained without cropping or distortion. All practice text, original images, audio sources, URLs, access rules and program landing remain unchanged. Versioned the shared stylesheet URL on the three library pages to avoid stale mobile styles.
Validation: static HTML/HTTP/asset/route checks, equal shared frame rules, responsive breakpoints, unchanged audio, links and protected files passed. check-site.py reports the pre-existing analytics consent hash mismatch; check-browser.cjs cannot launch the unavailable local Chromium executable. Live desktop layout checks follow deployment.
Rollback: revert the release merge; base c970f51993854e93f12fd659c2c43a56ad79ddfa.


## 19 December 2026: first paid meditation player, branch only

Prepared in codex/first-paid-meditation-player from 34ca5908a895b1f614d6f5498ed4a42a8164b0ca. Not deployed. Rollback: revert this branch change; main is unchanged.

The first approved practice uses the R2 Worker preview and GET /ticket authenticated with the current session, followed by native audio streaming through /s/. The Supabase JWT is never placed in the media URL. The player validates the media origin/path and ticket TTL, renews before expiry during playback, retains position and pause state, and disposes media on logout/navigation. Other products retain get-asset-url. The exact product UUID selects this bridge without pretending Worker URLs are Supabase storage paths. Product access is checked for the current user before mounting the player; the Worker remains responsible for server enforcement.

The catalog uses approved fragment copy, visible error/retry, and an accessible hidden title for the signed cover. Sales for this first practice remain explicitly gated in actions(), independently of product publication. Remove this gate only after payment acceptance. No products, prices, credentials, provider configuration or entitlements are changed by this frontend patch.

Validation: JavaScript syntax, check-meditation-audio.cjs, check-meditation-store.cjs (jsdom), check-account-auth.cjs (jsdom), check-consent.cjs and git diff --check pass. Contract fixtures cover request deduplication, position retention, denial, invalid URLs/TTL, renewal scheduling, disposal and late responses. No real payment or paid recording was requested by these tests.

Required broader checks attempted: check-site.py reports existing baseline hash mismatches for analytics-consent.js and tarotschool-model/index.html; both files match origin/main byte-for-byte. check-browser.cjs cannot launch because /usr/lib/chromium/chromium is absent. Desktop/mobile layout, Safari/iPad streaming and live entitlement playback remain unverified. Worker source review and separate test-account acceptance remain outstanding. Signed provider events, refunds, isolation and purchase-to-access acceptance are not established by these fixtures. The Worker currently reports a maximum 10-minute revocation delay; release acceptance remains pending.

Follow-up, first-practice branch only: personal library, history, codes and catalog ownership explicitly filter the session user (including for admin accounts); async views ignore stale responses after sign-out/account switch, and the ticket loader will not use another user's session. New check-meditation-cabinet.cjs uses synthetic products, sessions and responses to exercise the cabinet-to-ticket path, including unentitled access despite a paid URL, server denial, admin ownership filtering, and late response after logout. This is not a live payment/session/media test. No database policies or production routes changed.

19 December: phased release authorised; reviewed provider flags now permit separate Stripe and Tribute activation, both stay false pending their respective acceptance. Stripe first; unknown or unverified provider must remain hidden, and the server must enforce eligibility independently of this presentation gate. Integrated current main changes without removing the new club section or other main changes. No live sales, production publication or database changes. Synthetic storefront checks cover all four gate states.

### First paid practice: checkout-return interface (19 Dec)
The existing `?paid=1` return remains compatible and displays pending status with a manual refresh. The optional contextual return `?paid=1&paid_product=proshchenie-i-prinyatie-roditeley` shows the specific pending text; it confirms **access**, not transaction completion, only when the exact practice is in the logged-in user's server-returned active entitlements. A store return `?cancelled=1#proshchenie-i-prinyatie-roditeley` can show the approved cancellation text. These optional parameters are not yet provided by deployed create-checkout v11; any server rollout must be separately reviewed. Both provider flags remain false. Synthetic cabinet/store/auth/ticket checks pass; no live payment, entitlement, browser/device playback, or publication verified by this change.

### First paid practice: renewal after a long pause (19 Dec)
The player now starts renewal from a native seek or play intent when the ticket is due for renewal, rather than relying only on playback or a media error. It retains the requested seek position even if the old source resets it while the request is pending, keeps a paused player paused, shares concurrent renewals, and ignores late media events after denial/disposal. A 60-second valid ticket uses a shorter renewal lead to avoid an immediate refresh loop. Synthetic tests cover expired paused seek, play intent, fresh seek, denial, position, disposal and short TTL. No device playback, real session, payment, publication or access grant was tested by this change; iPad/Safari remains required.

### First paid practice: delayed access after checkout (19 Dec)
When the optional exact-product payment-return context is present and the first practice is missing from the current buyer's active server-returned entitlements, the cabinet now makes up to ten sequential checks (3 seconds apart) and refreshes the library only after the exact right appears. No payment-status query parameter grants access. A failed read is not confirmation; timeout keeps the manual refresh and a pending message. The watch is disposed on logout/account switch/navigation and discards late responses. Generic `?paid=1` remains unchanged; the deployed checkout does not yet send the optional context. Synthetic tests verify delayed grant, timeout, wrong/generic return, no ticket before opening the practice, and termination on sign-out, and the existing store/auth/audio tests pass. No real payment, device playback, publication or direct entitlement change is established by these checks.

### First paid practice: sign-in guidance on a checkout return (19 Dec)
An unauthenticated buyer who returns with `?paid=1` now sees the existing instruction to use the email supplied at checkout; the gift return likewise restores its guidance. Neither message confirms payment or exposes any paid audio. Four synthetic regression suites pass, including the checkout/gift/no-return login states. A local Chromium check could not start because the browser executable is absent; actual device playback remains a separate acceptance gate. Both sale flags remain off.

### First paid practice: browser review and isolated checkout routing (19 Dec)
The review-only GitHub Actions workflow runs on `codex/first-paid-meditation-player`, with read-only repository permission and no payment credentials. Chromium and WebKit both passed at 390px and 1024px with local synthetic authentication, entitlements and silent audio: no unpaid access, delayed entitlement refresh, native audio play/seek, expired paused seek obtaining a new ticket, denied renewal clearing the source, and logout. All four contract regression suites passed. The [review run](https://github.com/olgalightclub/olgalightclub.github.io/actions/runs/50595577617) is evidence of actual browser-engine behavior with intercepted test media, not real payment, actual customer audio, physical Safari/iPhone/iPad or a protected staging session. The dedicated first-practice Stripe route `stripe-parents-live` is wired behind the existing disabled Stripe flag, never through the legacy checkout route; the storefront rejects non-Stripe checkout URLs for this product. The same synthetic suite verifies separate provider flags and failure/retry behavior. Both flags are still false. The dedicated backend is not deployed, protected staging and physical-device listening remain release requirements. Main and production deployment are unchanged.

### First paid practice: proposed shorter media ticket review (20 Dec)
The 180-second ticket is a review candidate only; no deployed TTL or player runtime changes are made here. A deterministic 28:17-duration fixture tests fourteen renewals at 120-second intervals, preserving playback position, plus expired paused seek and denied renewal cleanup. The browser fixture now exercises both 600-second and 180-second lifetimes in Chromium and WebKit. These tests use only synthetic data and silent media. Changing ticket duration alone limits new requests after a refund to the remaining ticket lifetime, not playback of already buffered or downloaded bytes. Actual device playback, current Worker verification, and protected payment/access acceptance remain separate release requirements.

### First paid practice: public excerpt browser smoke test (20 Dec)
This review-only test loads the already-public excerpt into the catalog with an anonymous local product fixture, allowing only its exact public MP3 route as an external request. It checks native playback, seeking, excerpt duration, response type and Range status in Chromium and WebKit at 390px and 1024px, with sale flags still off. No live catalog listing, paid file, auth token, checkout, or physical device is exercised; no audio artifact is retained. Browser results must be inspected separately before claiming a pass.

### Public excerpt: native desktop/mobile-engine diagnostic (20 Dec)
Chromium passed at 390px and 1024px with the actual public excerpt (554.6 s, initial play and seeks at 300/548 s, audio/mpeg and real HTTP 206, no credentials or provider calls). Linux Playwright WebKit starts the same MP3 and reports duration 554.64 s, but after seek to 300 s its native play() remains pending with readyState 2 and a stalled event. The application and both independent raw HTML controls (remote public URL and bounded same-origin in-memory copy of the exact public MP3) reproduced the failure; the same-origin control uses no Worker, application JS, or request interception. Thus this is not isolated to the catalog or Worker transport; the root cause may be the Linux media stack or MP3 format. CI is intentionally red for this unresolved native seek check, not waived as a pass. Existing synthetic cabinet and ticket tests pass on both engines. [Diagnostic run](https://github.com/olgalightclub/olgalightclub.github.io/actions/runs/50661294492). Physical Safari/iPad, independent audible boundary and real protected browser playback remain unverified. No runtime, production storage, sales flags, payment or main changes were made in this diagnostic.

### Public excerpt: Apple WebKit and MP3 format controls (20 Dec)
The [macOS 15 arm64 Playwright WebKit 26.5 job](https://github.com/olgalightclub/olgalightclub.github.io/actions/runs/50667255735/job/156343060153) passed the unchanged real public MP3 at 390px and 1024px: 554.640 s, separate native play promises resolved, playback resumed at 300/548 s, audio/mpeg and actual HTTP 206. Chromium passed again. The [Linux WebKit diagnostic](https://github.com/olgalightclub/olgalightclub.github.io/actions/runs/50667255735/job/156343060611) identified a 48 kHz stereo MPEG-1 Layer III CBR 256 kb/s file with Info index and TOC. Packet-copy remux retaining the index matched the original compressed packet and decoded PCM hashes. The no-index copy matched compressed packets but not decoded PCM (potential gapless/padding effect; not a replacement candidate). In raw HTML on loopback, the original, both packet-copy variants, and a separately generated synthetic 48 kHz stereo CBR 256 kb/s MP3 all reproduced the Linux WebKit seek-300 stall; continuous seek also failed. This evidence isolates the observed failure to the Linux WebKit MP3/media environment rather than the approved recording, index choice, application, or Worker transport within the tested matrix. No need to re-encode, trim or replace the excerpt on this evidence. The strict Linux diagnostic is still red; it is not labeled as accepted. macOS WebKit is not a physical iPad or Safari test. No protected full audio was downloaded, no media artifact retained, no main/runtime/payment/RLS/sales change. Physical-device acceptance and real protected draft UI remain open.

### First paid practice: native MP3 ticket-renewal and site regression (20 Dec)
Review commit `0edb1b51a07ac062fb2ade875f84259e01fe0997`, [CI 50673788228](https://github.com/olgalightclub/olgalightclub.github.io/actions/runs/50673788228). Chromium and macOS 15 arm64 Playwright WebKit 26.5 passed all eight strict cases across 390/1024 px and ticket TTL 600/180 s: actual approved **public** MP3 in an otherwise synthetic protected cabinet, successful native play promise, active seek at 300 s with expired-ticket renewal and actual playback resumption, paused seek at 548 s with renewal preserving pause, subsequent native play and progress, simulated refund/denied renewal clearing the source, logout. The public MP3 was temporarily served from memory with Range 206. Synthetic authentication, entitlement, /ticket, /s and time advance were isolated to the browser test; no customer account, real paid audio, credentials, real checkout or paid media artifact. All earlier WAV cabinet cases passed on Apple WebKit and Chromium; both widths of the real remote public excerpt passed too. Linux WebKit again failed on public MP3 seek and raw local/remote and independent synthetic MP3 controls, so the subsequent strict MP3 cabinet step was skipped on Linux; WAV cabinet checks passed. This is a genuine red diagnostic, not waived as a pass.

The [site regression job](https://github.com/olgalightclub/olgalightclub.github.io/actions/runs/50673788228/job/156363596459) tested both exact main and review trees. Protected files and baseline site routes were byte-identical; the current loopback smoke passed at 390/768/1024/1440 px on both trees (menu, historic anchors, event and signup identifiers, saved code add/remove, bilingual route, analytics consent reject/accept and no live outbound submissions). The required legacy scripts failed identically on both trees: check-site.py on pre-existing analytics-consent.js and Tarot landing baseline hash mismatches; check-browser.cjs on the ambiguous nav selector. The overall CI remains red, and those historical production files/tests were not modified to hide it.

Server status observed separately: draft, price $15/1500 RUB, allow_download=false, Tribute ID absent, QA v10 and existing production functions unchanged, four refunded QA orders, zero paid orders and active rights. Previously verified signed Stripe Sandbox fulfillment/refund with normal QA auth and actual 180-second ticket expiry is distinct from these browser fixtures. Real protected draft UI with authorized QA login, physical iPad/Safari and audible boundary, live Stripe fulfillment and actual verified Tribute mapping remain separate acceptance requirements. Both sale flags remain off. Main, production storage, provider settings and access policies remain unchanged.

### First paid practice: entrypoint cache versions (20 Dec)
Review-only commits `9663121` and `83d8c56dbfc13ffa848ec09f8337e70f039fe387` change precisely the account and storefront module script URLs to `?v=20261220-parents1`, so a future approved release does not reuse the previous module cache keys. No design, JavaScript runtime, production route, provider flag or server change. This is cache-key versioning, not proof that all existing clients have reloaded the new HTML; server-side legacy checkout exclusion is still mandatory. [CI 50679740774](https://github.com/olgalightclub/olgalightclub.github.io/actions/runs/50679740774) on the exact changed code: Chromium and macOS Apple WebKit passed the public MP3 checks and all eight strict synthetic-ticket/public-MP3 cabinet cases; four widths of current site smoke passed on main and review. The overall workflow is red: unchanged baseline static and legacy nav-selector failures on both, and Linux raw MP3 seek diagnostic still failed. No physical iPad, real protected draft session, live webhook, full paid file transfer, or release acceptance. Both sale flags remain false; main unchanged. This release-note-only commit omits a redundant workflow rerun; the code-tested commit is explicitly linked above.


## 20 December 2026 — public prayer
Independent release: Молитва принятия, complete 4:40 recording; no account/payment dependency. Approved cover converted to WebP; original recording encoded AAC for web playback. Only public library files changed; paid practice branch unaffected.


## 20 December — isolated first-practice Stripe path
Database migration parents_dedicated_stripe_legacy_isolation requires the exact first-practice row to have no legacy Stripe price ID. Dedicated stripe-parents-live v5 retains the verified exact price constant and requires the NULL isolation guard, $15, draft/published and configuration checks. Store release flags remain off. 48 synthetic guard combinations and jsdom storefront passed, temporary PostgreSQL test rolled back. Actual dashboard tests: legacy and dedicated exact slug each HTTP 404 not_for_sale while draft. Read-only Stripe provider verification using configured restricted key: exact live active $15 USD price, HTTP 200; diagnostic retired. CI 50704616424: Chromium and Apple WebKit passed, existing Linux raw MP3 diagnostics and legacy baseline scripts remain red as before. No real payment or protected full audio transferred. Main public prayer commit merged into review only, no paid publication.

## 20 December — public catalog entry prepared (review only)
The existing Practices page now has a paid-practice card with the approved cover, duration and exact first paragraph, linking directly to the dedicated storefront card. The storefront scrolls to the requested published card after its async load. Release these files only together with the accepted paid-product publication; do not expose a dead purchase path while the product remains draft. At this review point both sales flags remained off. No full audio or payment credentials are in Git.

## 20 December — protected owner acceptance and Stripe release gate
The existing owner administrator account passed the real protected cabinet flow on the exact reviewed UI: no entitlement showed no player; a temporary non-purchase entitlement issued a 180-second ticket; the full 28:17 recording loaded through private 206 Range responses, native playback advanced and seeking to 5:00 resumed; removing the temporary entitlement removed the player; explicit logout passed. The temporary entitlement was deleted immediately, and no commercial purchase or payment was created. The Stripe presentation flag is now on for the first practice; Tribute remains off until its provider mapping and signed fulfillment are accepted. Publish the product row and enable the dedicated server gate only with the main merge; rollback is product draft plus the dedicated server gate off.

## 20 December — catalog heading copy update
At Olga’s request, both visible labels «Платные практики» in `library/index.html` became «Идите глубже». Existing anchor, destination links, payment and audio code are unchanged. Local Chromium catalog check passed at 390px and 1440px (heading, jump link, practice link, no horizontal overflow). Legacy static checks returned identical pre/post errors (dynamic product anchor and existing protected-file baselines); legacy browser check still stops at its existing ambiguous nav selector. Rollback: revert the copy-only commit `6cdb879`.

## 20 December — first-practice currency choice
At Olga's request the first practice has one collapsed «Купить» button; expanding it shows $15 and 1500 RUB. Expansion makes no network call. Stripe checkout retains the dedicated route; the RUB option is disabled and explicitly unavailable until Tribute's verified fulfillment is accepted. The existing provider gates remain unchanged. Production DB readback: published, both prices correct, Tribute ID NULL. Synthetic JSDOM and real Chromium (390/1440, local provider fixtures) verify disclosure, both options, disabled RUB, no request on expansion, exact Stripe route and untrusted checkout URL rejection. Existing legacy static/browser failures remain unchanged; no real payment or secret used. Rollback: revert this PR.


## 20 December — responsive meditation catalog
A single published practice fills its section; at 761px and wider the existing cover is alongside the details and purchase controls, otherwise stacked. Multiple products use an auto-fitting grid. Storefront JSDOM regression passes, including preview, cancel anchor and unchanged independent currency gates. Local Chromium executable unavailable in this environment; verify the live catalog after release. No product or payment state, audio URLs, protected access, or shared cabinet styles changed. Rollback: revert the layout PR.

## 21 December — first-practice RUB option
Owner approved enabling Tribute without a real test charge after provider-signed transport and atomic synthetic purchase/refund/verified-email claim acceptance. The storefront only enables the exact first-practice OGF URL at 1500 RUB and directs buyers to choose Email and return to the same-email cabinet. Actual purchase-event delivery and first customer access remain unverified until a genuine customer purchase; monitor and investigate any missing access against confirmed payment. No Stripe, audio or backend changes. Rollback: revert this PR to disable RUB.


## 22 December 2026: meditative practices announcement
Added a third announcement card on Russian and English homepages linking directly to /library/, with the existing practice illustration, a dedicated slide selector and a scoped lavender background. Copy reflects the current catalog of three open practices and three paid previews. Existing event cards, routes, scripts, payments, consent and the two-second slideshow interval are unchanged. Updated the announcements-tab summary to include practices.
Validation: exact change allowlist and catalog/asset checks passed. Local Chromium smoke test could not launch in this execution environment; production browser verification follows deployment. No purchase or subscription submitted.
Rollback: revert this PR; base 7a1828f4b1489b6b56bbe82398e1e2d3faa4e09b.


## 25 December 2026: cabinet authentication feedback
Bound auth HTTP requests to 20 seconds while preserving caller cancellation and request headers. Signup/signin/code forms now show an immediate busy state, visible actionable errors near the submit button and a dedicated email-confirmation step after a successful unconfirmed signup. Password inputs receive the same accessible sizing as name/email. Bumped page asset versions. No account, password, auth policy, database, consent or purchase-access changes.
Validation: real vendored Supabase SDK with mocked success, network error, rate limit and aborted timeout passed; duplicate pending submissions suppressed and signup metadata unchanged. Syntax and scoped static checks passed. No live registrations, emails or subscriptions submitted. Actual mailbox delivery and the reported client's account state were not verified; frontend repairs do not prove delivery.
Rollback: revert this PR to 6903abab12d338deb433b1da6617ec2ac78702eb.


## 27 December 2026: Marina annual Tarot forecast
Published the owner-approved forecast announcement on Marina's profile: 2027 navigation, existing portrait, highlighted 7 January deadline with clock icon and exact owner-supplied Acuity product URL (2360274). Preserved modeling landing, about, guide and lesson routes; removed the expired 19 December invitation from this profile. Homepage Marina card links to the forecast while retaining modeling and about. Scoped CSS provides stacked mobile layout and readable controls.
Validation: scoped static checks and diff whitespace passed; protected production files unchanged. Browser Acuity page displays Marina's annual Tarot forecast at $100, text delivery without appointment scheduling. No purchase or customer data submitted. Legacy full static checks retain baseline library-anchor/hash failures; local browser script cannot launch because Chromium binary is absent. Live render and CTA verification follows deployment.
Rollback: revert this release PR to base 0c767d53084d8193079cbc9710185673edc7e5b6.


## 27 December 2026: replace completed workshop announcement
Replaced the expired 19 December modeling announcement on both homepages with Marina's personal 2027 Tarot forecast. A large orange clock notice emphasizes booking only until 7 January 2027. CTA routes to /marina-profile.html#forecast; order remains on Marina's page using the verified Acuity link. Retained the other announcement slides, two-second interval, motion controls and workshop archive. English copy identifies the Russian-language product.
Validation: scoped card/link/deadline checks, no unrelated changes, protected-file preservation and whitespace pass. Legacy static baseline/library-anchor failures and missing local Chromium remain; live verification follows deployment. No transactions or subscriptions submitted.
Rollback: revert this PR to 1f01b77619c1caec8210b80c9aa1e9fec7c358a6.

## 29 December 2026: Вечериночка «Новогодний переход»

Added the approved invitation poster as the first homepage announcement and a Russian event detail page at /vecherinochka-2027/. The exact public Zoom registration URL was supplied by Olga. Event: 4 January 2027 at 20:00 MSK (09:00 Pacific). Other announcement cards, original home links and IDs, and the existing consent implementation remain unchanged. Added the event URL to sitemap. No attendee data or private join links stored.

Validation: focused static checks passed for all original home links/IDs, four ordered cards and navigation dots, poster dimensions and decoding, event date/time, exact Zoom CTA, consent script and sitemap; local HTTP returned 200 for home, event page and poster. Full project-wide scripts were attempted but could not complete: full checkout blocked by TLS certificate error; baseline/git history absent in local snapshot; Chromium executable unavailable. No live registration submitted or email delivery verified. Rollback base: 324ceed13a742f09d677527f8866e0172b680aed; revert merge to remove only this announcement.

### Editorial correction, 29 December 2026

At Olga's direction, removed unapproved programme specifics and role assignments from the event page; retained collaborative fairy tale, Marina's general 2027 Tarot forecast, conversations, depth, wonders and surprises. Corrected Russian surname inflection in body and sharing metadata (Мариной Мустафой, Марины Мустафы). Poster, date, CTA, and all original links unchanged. Focused copy and exact link-preservation comparison passed; full local browser/checkout suite remains unavailable as noted above. No registration submitted.


### QR-linked introductory card pages · 30 December 2026
Added an independent Russian-language deck directory at `/c/` and ten permanent card URLs `/c/000/` through `/c/009/`. This release follows the current printed numbering: Consciousness 000 unifies nine primary codes (001–009). Existing `/codes/` and English routes remain unchanged. Open pages show the printed card, introductory meaning, formula and question/invitation; deeper practices, keys and authenticated digital guide remain future work. No changes to payments, accounts, advertising, CNAME, protected pages, consent or legacy routes. Added 11 sitemap entries. Focused local HTTP checks for all 10 QR routes, directory HTML, local links and image decodes passed. Full checkout failed with TLS certificate error and repository-wide scripts could not finish from partial checkout; Chromium executable unavailable, so local browser/layout suite not verified. Rollback: revert this release; base 47ec96876760b4d8d4bac5310560fb9b0b3c6f5f.


### QR introduction / free newsletter · 30 December 2026
Replaced the public QR directory at /c/ with a free newsletter invitation using the dedicated published Sender hosted form b8q995, group Light Life Codes · Знакомство, redirect /c/explore/. Moved the introductory card directory to /c/explore/ (noindex, not in sitemap); all ten individual QR destinations and existing /codes/ and EN routes remain unchanged. The session flag only remembers a visit, not identity or subscription verification. Static pages and direct links remain publicly accessible, not a security boundary; authenticated digital guide and paid access remain future work. No existing signup, user accounts, payments, or individual QR content changed. No live signup submitted; hosted form settings verified in Sender; focus checks verify routes and exact hosted URL. Full local checkout and browser suite remain unavailable as described above. Rollback base: e718e1cf050a27c770ea4a5826ff15b49ef585eb.
