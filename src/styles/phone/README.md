# Phone design

All phone / responsive CSS (`@media` rules with `max-width`) lives in this folder.
It is imported **last** in `src/main.tsx`, so these rules always win over the
desktop stylesheets — editing desktop sizes in `app.css` can no longer break the
phone layout.

## Files

| File | Extracted from |
| --- | --- |
| `app-phone.css` | `src/styles/app.css` (reader, sidebar, shell, global UI) |
| `landing-phone.css` | `src/styles/landing.css` |
| `plans-phone.css` | `src/styles/plans.css` |
| `new-designs-phone.css` | `src/styles/new-designs.css` |
| `reader-final.css` | Final phone reader design layer (loaded last) |

## Rules

1. For the reading page, put every new phone override in `reader-final.css`.
   It is the last stylesheet loaded and is the single source of truth for the
   phone reader layout (control bar, chapter actions, split view, spacing).
2. For other pages, put overrides in the matching file here.
3. Do **not** add `@media (max-width: …)` blocks to the desktop stylesheets —
   they would load earlier and lose to these rules.
4. Keep these imports last in `src/main.tsx`. If a new stylesheet with phone
   rules is added, add its extracted phone file here too, after the existing ones.
5. `@media (min-width: …)` rules stay in the desktop stylesheets; they never
   apply at the same time as these, so there is no conflict.
6. `@container (max-width: …)` queries in `home.css` are component-scoped and
   stay there.
