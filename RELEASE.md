# Olga Light homepage and Vydykhay release

Prepared 9 December 2026 (America/Los_Angeles). User authorized joint publication of the reviewed homepage and the final Vydykhay landing.

## Included
- Author homepage based on reviewed V2, approved bio and section palette, animated clickable code map, real YouTube links, Mailchimp forms and the five-second signup invitation.
- Vydykhay landing reconstructed as responsive HTML from approved review v13, preserving its text and the supplied illustrations and portrait. Start: 15 December.
- Homepage participation link goes to /vydykhay.html. The landing payment button uses the exact existing Acuity URL for product 2344310 at $10. Replacing this destination with the bot is deferred.
- Marina profile at /marina-profile.html links to the existing /tarotschool-model/ landing.
- Preserved every existing route, original full campaign URLs, Mailchimp identifiers, and protected analytics/privacy/CNAME bytes. Removed prototype upload controls and preview-only notes.

## Validation
- scripts/check-site.py: 22 HTML pages, links, anchors, protected-file SHA256 and original external destinations passed.
- Browser checks at 390, 768, 1024 and 1440 pixels: homepage and Vydykhay layout, mobile menu, homepage-to-landing link, exact Acuity destination, Marina route, code dialog, motion toggle and saved-code add/remove passed with no JavaScript errors.
- Analytics rejection loads no GA; acceptance loads one copy and persists. Remote GA intercepted; ingestion not tested.
- Acuity public product response lists price $10.00 and product 2344310. No purchase or subscriber form submission was performed. Payment completion and Telegram access were not tested.

## Known limits
- Saved codes remain browser-local, without an authenticated personal account.
- Newsletter uses the existing Mailchimp form; no live subscriber created during this release.
- Existing privacy notice preserved, not a new comprehensive legal review.
- The protected Tarot landing retains its pre-existing mobile overflow; not changed by this release.
- Video cards are manually selected published videos, not an automatic YouTube feed.

## Deployment and rollback
Existing GitHub Pages on main, unchanged hosting/domain. Previous production: d948654b17e429075ff6d83127b7a614d8def5e2. Roll back by reverting this release commit/merge, preserving all earlier routes.
