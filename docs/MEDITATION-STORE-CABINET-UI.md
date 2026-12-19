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

[Interactive visual of catalog and cabinet](https://chatgpt.com/library?file_id=libfile_22971de316e88191bec8d76c4c4696b8&account_id=personal).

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
