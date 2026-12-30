# Light Star Club


## 26 December 2026: Mighty course image copies (branch)

Eight 128×128 AVIF space logos observed in Mighty Space Branding were saved to `assets/club/covers/` under the matching Supabase course slugs. The closed club's course cards now render these local assets. The images are course logos, not slide presentations or lesson thumbnails. No course status or access record was changed.

Validation: each AVIF decoded as 128×128; `node --check account/club/club.js` passed. Full `scripts/check-site.py` did not complete from the GitHub ZIP because it requires the repository's Git history (`origin/main` and the baseline commit). `scripts/check-browser.cjs` could not start Chromium in this environment (`/usr/lib/chromium/chromium` missing). The image rendering in an authenticated course card remains unverified; do not claim production display. Publish only after browser and access checks. Rollback: revert commit `6a239f8d85f3f2cc23c9bc9c695f72158df933ad` (or the eventual merge).


## 30 December 2026: January club interface

The club entry link keeps the join parameter. The dashboard links to practice and article filters, offers a local journal download, and distinguishes common and personal codes. The calendar and Telegram chat remain pending. Chromium tests with fixture data passed at 390, 768, 1024 and 1440 pixels. Real signed-in testing remains outstanding. No course or access records were published. The database now scopes lesson reads to the matching course and grants only the necessary course columns to authenticated readers under RLS.
