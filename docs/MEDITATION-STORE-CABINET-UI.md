# Meditation catalog and existing cabinet: UI integration

Prepared 18 December 2026. This change targets the existing test cabinet; it does not activate paid sales.

## User journey

- `/library/` remains the public entry from the homepage. Open recordings stay accessible without registration. `Дыхание потоками` is already public; `Молитва принятия` is also free by Olga's latest decision, and needs its own public audio page before being added to the live listing.
- Visitors browse covers and descriptions, listen to an excerpt, then choose a paid practice. Price and payment buttons must come from the configured product, never from mockup values.
- After confirmed payment, the existing backend grants an entitlement to the buyer. `/account/` shows only products that person owns or has added, with `Продолжить погружение` for meditations.
- The full audio player remains behind the existing entitlement check and `get-asset-url`; no protected audio is embedded into the mockup or public repository.
- Keep `Мои медитации`, `Мои курсы`, `Мои коды`, `История покупок` and `Мой профиль`. Empty course and code sections stay visible.

## Prepared frontend changes

- Reused account/account.css, account/account.js and account/meditations/store.js. Supabase clients, login, payment functions and entitlement checks retained.
- Unified milk/turquoise/orange styling; 3:2 covers preserve the signed artwork without square crops.
- Added the agreed meditation/course continuation labels and a product cover above the existing protected player.
- Corrected the public test-store heading from `Мои медитации` to `Авторские медитативные практики`; grouped open items separately from paid items and series.
- Existing public Flowing Breath links directly to its public page, without requiring registration.

## Review visual

The interactive design visual is kept in private project files. No private preview links are distributed with this repository.

The visual uses illustrative owned products to explain the post-purchase state. It does not assert that those purchases occurred. Prices, playback of unfinished excerpts and checkout are not simulated as completed operations.

## Remaining integration before live sales

1. Load the approved product description, signed cover, final audio and excerpt for `Прощение и принятие родителей` into the existing admin/product model. Apply only approved USD/RUB prices and working providers.
2. Verify the currently configured Stripe/Tribute/PayPal channels separately. Earlier Notion reports described test implementation and missing secrets; those reports are not proof of current payment readiness.
3. Test email-code entry, payment confirmation, entitlement, full playback, second login and refund. Check mobile layout and another account's access isolation.
4. Bring the accepted presentation to `/library/` while preserving the existing open practice and other library links. Add the `Мой кабинет` navigation entry only after acceptance. Keep the current storefront and cabinet noindex during testing.
5. Implement the visual `Новое` filter only from explicit publication metadata. It is illustrated in the visual, not invented from product sort order in this source change.

## Validation and rollback

Node syntax checks and diff whitespace check pass. All internal-link checks in scripts/check-site.py pass; its remaining failure is the pre-existing analytics-consent.js baseline hash mismatch. This file is identical to origin/main and unchanged by this work. Browser QA is not completed: the environment has no Chromium binary or usable local browser forwarding. The provided visual is an HTML/CSS print render, not a screenshot of a deployed cabinet.

Base/rollback: origin/main at 3ea3ee1. Work is isolated on feature/meditation-library-ui. No public site, payment, product price, storage permission or customer access has been changed.

## Email entry and profile correction, 18 December 2026

Olga's device test confirmed email delivery but exposed an unstable return from Gmail to the code step and the old cabinet presentation. The pending address and optional registration display names now survive a reroute/reload for 15 minutes; the OTP is never persisted. Visitors can also open the code field explicitly without sending a second email. Send failures no longer claim that a message was sent.

New registrations collect first/last names before requesting a code. Existing accounts enter with email, and complete missing names after authentication. Profiles keep their existing combined `name` column; first/last names are also kept as display-only Auth metadata. This does not change RLS, roles, entitlements or schema. The greeting uses only the first name. The profile editor uses the same persistence path.

The cabinet offers a dismissible, optional updates invitation with the existing Mailchimp audience/form identifiers from the live Magic Camp page. Nothing is submitted automatically. The external service handles the actual subscription result. No successful subscription is simulated in the cabinet.

Validation: `scripts/check-account-auth.cjs` passes with jsdom 26.1.0 supplied through JSDOM_MODULE. It checks registration names, OTP persistence across events/reroute/reload, successful and expired verification, name completion, personalised greeting, and newsletter markup/dismissal without real email or subscription submissions. `node --check` and `git diff --check` pass. The site checker retains the unchanged analytics-consent.js baseline mismatch. The broad local browser checker cannot launch: `/usr/lib/chromium/chromium` is absent. Deployed form inspection is performed through the available cloud browser. Real delivery was confirmed by Olga; a complete real verification after this fix remains a user acceptance step.

This release is for the requested cabinet-entry test; it does not enable paid sales. Roll back by reverting this PR merge. The pre-change main commit is 3ea3ee1b65a835d6ec9a61fa215bf4b66a0d3117.
