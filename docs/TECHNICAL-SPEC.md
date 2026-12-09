# Light Life Codes — V1 technical specification

Date: 2026-12-09. Goal: publish a usable first version without waiting for full content.

## Recovered decisions
Home: Hero → upcoming events → ten codes/requests → Magic Camp → LightStarClub → My Codes → author → subscription.
Light: осознать. Life: прожить. Codes: раскрыть.
Primary brand turquoise #0B8C87, milk background, orange actions, lavender meditation areas. Source: latest project conversation decisions retrieved on 9 December. Do not replace with October palette D.
Magic Camp is a separate program. «Выдыхай» is separate, year-round, with its own landing developed elsewhere.

## Implementation and routes
- /: public homepage, preserved legacy anchors, event link to existing Tarot landing, original Mailchimp signup contract.
- /codes/: directory; /codes/{slug}/: ten readable entries with an observation prompt and working next steps.
- /my-codes/: locally saved selections, add/remove; transparent explanation that there is no account or cross-device sync.
- /magic-camp/: complete existing course copied from original home, same registration/payment links.
- /about/, /team/, /community/, /library/: meaningful initial content and existing public destinations.
- /tarotschool-model/ and /privacy/: protected existing pages, unchanged.
- sitemap.xml, robots.txt, canonical/OG metadata on new pages.

V1 delivery uses existing static GitHub Pages infrastructure. Supporting color tokens are provisional implementation details. Full EN content, automatic YouTube feed and any hosting/Next.js migration are subsequent work, not silently claimed complete. YouTube uses a real channel link in V1, not a fake automatic feed.

## Analytics and campaign registry
Existing consent script and measurement ID G-J9XCBEVC17 remain unchanged. New pages load the same script once. URLs are not rewritten. Existing UTM queries remain attached to the arriving page, and Google reads them after consent.
Important limitation: cross-page attribution before analytics consent is not persisted by the current script; this release does not invent tracking behavior or modify the established consent implementation.
Existing Facebook/Telegram full UTM URLs and the exact «Google Аналитика» workspace cabinet have not been retrieved. No replacements were generated. Notion records the unresolved migration rather than fabricated rows.

## Acceptance
All local links resolve; no dummy # CTA; mobile menu works; 390px and 1440px render without overflow; codes can be saved and removed; consent rejection makes no GA requests, acceptance initializes original tag; protected original files match SHA256; original external URLs and signup form retained; no duplicate analytics.

## Source and decision boundaries
Master Plan: https://app.notion.com/p/4241bee3be0581eb831efc662d6fb59f
Baseline: ea044c26e961e2b36b488ea721d5575917498abe.
Original discussions from Claude, Muse, Grok and Gemini were not retrieved in full. Do not claim full archival restoration or attribute invented decisions to them.
