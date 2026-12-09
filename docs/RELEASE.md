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
