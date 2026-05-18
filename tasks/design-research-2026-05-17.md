# Design Research - 2026-05-17

## Direction

Mecaniko should feel like an operations console for an independent Brazilian shop: calm, fast to scan, and visibly trustworthy. The redesign uses a restrained neutral system, dark persistent navigation, dense but legible tables/cards, a command/search center, and a single daily briefing model.

## Patterns Studied

- Vercel Geist: high-contrast colors, grid discipline, command menus, tight component surfaces. Source: https://vercel.com/geist/introduction
- Linear dashboards: metrics, charts, and tables in one page, with filters and drill-down instead of visual noise. Source: https://linear.app/docs/dashboards
- Stripe Apps: platform consistency, limited custom styling for accessibility, contextual views by workflow. Sources: https://docs.stripe.com/stripe-apps/design and https://docs.stripe.com/stripe-apps/patterns
- Shopify Polaris 2025: unified components across surfaces, performance, and evergreen UI delivery. Source: https://www.shopify.com/partners/blog/polaris-unified-and-for-the-web
- GitHub Primer DataTable: row/column semantics, clear scan hierarchy, right-aligned numeric data. Source: https://www.primer.style/product/components/data-table/
- Atlassian navigation redesign: one sidebar mental model, top bar for universal actions, consistency with room for role-specific needs. Source: https://www.atlassian.com/blog/design/designing-atlassians-new-navigation
- Slack 2026 updates: focused sidebars, Today-style landing views, and explicit AI/automation trust cues. Sources: https://slack.com/help/articles/115004846068-Slack-updates-and-changes. and https://docs.slack.dev/concepts/agent-design/

## Applied Decisions

- Navigation: persistent dark sidebar on desktop, bottom nav on mobile, universal search/create in the top bar.
- Dashboard: one executive daily briefing first, then drill-down KPI cards and operational lists.
- Workflow: board remains the main mechanic/recepcao surface, but with cleaner columns, denser cards, and stronger active/focus states.
- Visual system: neutral ink scale, workshop-safety amber as accent, petrol/green/blue/red for semantic status. No decorative blobs.
- Typography: zero letter-spacing, readable 14px base, tabular figures for money/counts.
- Accessibility: visible focus rings, keyboard command search, color backed by labels/status text where possible.
