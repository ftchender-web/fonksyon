# Architecture
- `src/lib/store.ts`: local-first store (localStorage) plus last-write-wins sync with `/api/sync`. Every entity is a generic record `{id, kind, data, deleted, updatedAt}`.
- `netlify/functions/sync.ts`: push/pull keyed on a `rev` sequence. Schema lives in `db/schema.ts`; migrations go in `netlify/database/migrations` (via `drizzle-kit generate`).
- `src/screens/*`: Dashboard, Habits, Tasks, Money. `src/components/forms.tsx`: bottom-sheet forms. `src/styles.css`: design tokens.
- `public/sw.js`: offline caching. `public/manifest.webmanifest`: PWA manifest and icons.

# Conventions
- All UI text is in Haitian Creole.
- No auth yet: every visitor shares the same data (the site is private to the team).
