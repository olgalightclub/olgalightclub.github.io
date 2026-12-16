# Light Life Codes — Codex instructions

## Authority and scope
User decisions of 9 December 2026 override historical October design specifications.
Project: Light Life Codes, Olga Light. Canonical origin: https://olgalightclub.com.
Do not reopen concept discussions. Report concrete technical blockers and necessary remedies.

## Architecture
Existing GitHub Pages repository. V1 uses static multipage HTML/CSS/JS compatible with the existing deployment. Do not switch hosting, DNS, CNAME, or deployment source without a concrete migration plan preserving every existing URL.
Historical Next.js proposal is not a completed migration. If introduced later, use static export or explicitly plan hosting, preserve legacy files byte-for-byte and verify route parity.
Shared styles/scripts: assets/site.css and assets/site.js. Content is rendered in HTML and readable without JS. No fabricated login, payments, prices, testimonials, or AI functionality.

## Design and content
Primary turquoise #0B8C87; near-white milk background, not beige. Orange CTA, lavender meditative sections. October lavender-first palette is superseded.
V1 implementation tokens: background #FAFBF9, orange #D95C20, lavender #ECEAF5, ink #174744. These supporting hex values are implementation choices, not separately recovered approvals.
Playfair Display headings, Figtree body with system fallbacks. Accessible focus, readable mobile text, reduced-motion support.
Latest user decision, 16 December 2026: nine codes: spirit, soul, freedom, knowledge, energy, emotion, body, consciousness, love. Spirit is central; Love is the foundation. Use the approved Russian descriptions verbatim. The former ten-code taxonomy and Attention-centered diagram are superseded. Keep legacy URLs and saved local selections functional; do not silently remap or delete them. Magic Camp is separate and works across codes.
«Выдыхай» is an independent year-round product. Its standalone landing page is out of this task's scope.

## Protected production contracts
Never change or remove tarotschool-model/index.html, privacy/index.html, analytics-consent.js or CNAME as a side effect. Baseline hashes: docs/baseline-sha256.json.
GA4 G-J9XCBEVC17 must load only through the existing consent implementation. Do not add duplicate tags or bypass consent.
Preserve full original URLs, query parameters, case, anchors and UTM. Never regenerate unknown campaign URLs. Do not append sitewide UTM to internal links.
Preserve Mailchimp u=0c55be8130b15e6921b5e93b4 and id=080aca0a28; existing signup action and fields; no live test submissions without instruction.
Existing Magic Camp page is available at /magic-camp/. Original home is recoverable from baseline commit ea044c26e961e2b36b488ea721d5575917498abe.
Keep existing root anchors #club, #about, #register, #community, #subscribe functional.

## Validation and release
Run scripts/check-site.py and scripts/check-browser.cjs against a local HTTP server. Check desktop and mobile, mobile menu, all internal links/anchors, saved-code add/remove, consent reject/accept, protected hashes, original external hrefs and form action preservation.
Do not claim remote services, transaction completion, analytics ingestion or attribution verified from an HTTP response alone.
Work on a branch. Publish only tested changes; keep rollback commit and record limitations in docs/RELEASE.md and Notion.
Never put private access links, user records, credentials or confidential team discussions into this public repository.



## Bilingual pages, 16 December 2026
Home, the nine-code catalog/detail pages and the browser-saved codes page have paired Russian and English URLs. Russian URLs remain unchanged; English pages live under /en/. Use manual, natural English translations, retain Olga’s spiritual vocabulary and avoid invented promises. Keep reciprocal RU/EN switches, canonical and hreflang links. The existing programs, videos, blog and newsletter remain Russian and are labeled honestly on English pages. Legal documents stay English-only. Preserve original form/payment/UTM routes and both languages’ shared consent storage.
