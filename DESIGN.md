# Mecaniko Design Notes

## System

The internal app uses the tokens in `frontend/app/globals.css` and Tailwind mappings in `frontend/tailwind.config.ts`. Product UI should stay restrained: surfaces, lines, ink neutrals, the warm Mecaniko accent, and semantic status colors.

## Layout

- Use `PageShell` for authenticated pages unless the page is a special full-height workspace like Chat.
- Use `Toolbar` above lists and tables.
- Use `DataTable` for dense desktop lists with mobile cards.
- Use `ActionPanel` for sticky side actions in detail workflows.

## Forms

- Use `FormField` with `.input`, `.select`, or `.textarea`.
- Use `FieldGrid` for responsive form columns.
- Use `FormAlert` for submit or validation errors.
- Use Brazilian masked inputs for phone, plate, CNPJ, CEP, and money where applicable.

## Interaction

- Use `Button`, `Confirm`, `Toast`, `EmptyState`, `Skeleton`, `MetricCard`, and `StatusDot` instead of page-local forks.
- Destructive actions need confirmation and touch-safe targets on mobile.
- Loading states should reserve the shape of the content.
- Error states should explain what happened and preserve user input.

## Brand Constraints

- No decorative gradients in internal workflow surfaces.
- No hero-metric template in authenticated pages.
- No nested cards.
- No native `window.confirm`, `window.prompt`, or `window.alert`.
- No silent catches.

