# Coco Schedule: notice of modifications

Coco Schedule is a modified version of **Postiz** (https://github.com/gitroomhq/postiz-app),
copyright the Postiz authors, licensed under the **GNU Affero General Public License v3.0**
(see `LICENSE`). This modified version is distributed under the same licence.

Operator of the hosted service: INFIFNI DEZVOLTARE SOFTWARE SRL, CUI RO40925626,
Sat Ghighiseni nr. 103, 417417, jud. Bihor, Romania. Contact: contact@infifnisoftware.ro

Complete corresponding source: https://github.com/infifni/coco-schedule

## Modifications (AGPL-3.0 section 5a)

| Date | Change |
|---|---|
| 2026-12-02 | Based on upstream Postiz `v2.26.0`. |
| 2026-12-02 | Rebranding: Coco Schedule logo, wordmark and favicons; user-visible "Postiz" brand replaced with "Coco Schedule" in the UI, translations, notification emails, error messages and the MCP server name (`tools/rebrand/rebrand.py`). References to upstream Postiz products (CLI, agent skill, official connectors, HubSpot app, Postiz Cloud) are kept. |
| 2026-12-02 | AGPL-3.0 section 13: "Source code" link on the login pages and in the app menu (`apps/frontend/src/components/ui/source.code.link.tsx`). |
| 2026-12-02 | Login page: removed upstream usage figures and testimonials, which describe Postiz, not Coco Schedule. |
| 2026-12-03 | Remaining upstream branding: post preview page wordmark replaced; sign-up page links to the Coco Schedule Terms of Service and Privacy Policy instead of postiz.com; brand URLs in `apps/frontend/src/components/ui/brand.config.ts`. |
| 2026-12-02 | TikTok post settings follow TikTok's Content Sharing Guidelines: no preset privacy level, comments off by default, Music Usage Confirmation always shown before publishing, and "Your brand" or "Branded content" required when commercial content is disclosed. |

The full list of changes is the git history of this repository compared with the upstream tag.

## Known items

* The billing pages (shown only when Stripe is configured) still contain upstream usage
  figures. Review them before enabling billing.

* TikTok guideline items still to check before the TikTok audit: privacy options taken from
  `creator_info` (`privacy_level_options`), showing the creator's nickname in the post editor,
  and blocking "Only me" when "Branded content" is selected.

## Trademarks

"Postiz" and its logo belong to their owners and are not used as the name of this service.
The Coco Schedule name and logo are not covered by the AGPL-3.0 licence.
