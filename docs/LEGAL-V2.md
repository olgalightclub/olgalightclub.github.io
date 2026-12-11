# Legal package v2 integration

Prepared from the user-supplied Muse package dated 10 December 2026, replacing v1.

## Prepared changes

- Full bilingual Privacy, Terms, Refunds, and Cookie Policy pages, one document date.
- Original analytics notice integrated into Privacy, retaining #browser-storage.
- Four document links, contact email and bilingual educational disclaimer on every page.
- Approved refund sentence immediately after Exhale payment button and Tarot paid choices, with Terms and Refunds links.
- Bilingual Tarot disclaimer on the school landing and Marina profile.
- Consent banner uses v2 wording and Cookie Policy link; existing refusal, withdrawal and single-tag contract preserved.
- GA cookie duration explicitly set to 63,072,000 seconds (two years) to match disclosed duration.
- Olga approved omission of the mailing address for now; both language placeholders removed. Seller name and email retained. Temporary noindex removed.

## Factual adjustments to the supplied copy

- Analytics technical data is collected only after affirmative consent.
- Newsletter unsubscribe stops marketing; it does not automatically delete a Mailchimp contact. Deletion requests are separate. Source: https://mailchimp.com/help/view-unsubscribed-contacts/
- Consent choice uses localStorage, not a necessary cookie. Selected-code localStorage and newsletter-dismissal sessionStorage are disclosed separately.
- Existing Privacy instructions now point to the working analytics settings button.

## Validation

PASS: scripts/check-site.py (26 pages, all internal links and anchors, original registration routes, protected file change ledger).
PASS: scripts/check-consent.cjs (no analytics before consent or after refusal, one tag after accept, withdrawal/reload).
PASS: node --check analytics-consent.js.
PASS: every previously published external href, form action and input value preserved across all existing pages; legal navigation and consent script on all 26 pages, no duplicate IDs; EN/RU copy present; no product prices/dates or editorial package instructions in legal text.

Browser QA passed for desktop document rendering and Exhale payment notice; Privacy and Terms at 390px have 18px body text and no horizontal overflow. Refusal through the real consent banner leaves zero GA scripts loaded. Mailchimp tag/welcome delivery has not been tested; no live subscription was submitted. This is technical installation, not a legal opinion or a claim that legal applicability and provider account settings have been reviewed.

## Release status

Prepared for publication after Olga approved removing the address placeholder, retaining seller name and email. Base production/rollback commit: 1f2f36ac2db6d53782304d49733b1acc02eca86c.

Publication and production verification are recorded in Notion. This file documents the prepared release, not proof of deployment.
