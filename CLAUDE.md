# ClearWave: instructions for Claude

SvelteKit 2 + Svelte 5 (runes) + Supabase + Tailwind v4. Multi-tenant: every row belongs to an
organization (`org_id`). Users are `admin` or `technician`. Business timezone: `Australia/Sydney`.

## Before you finish any change

Run all three and fix what they report. Don't hand back work that fails them:

```sh
npx svelte-kit sync && npx svelte-check --tsconfig ./tsconfig.json   # 0 errors
npm run lint                                                         # prettier + eslint, exit 0
npx vite build
```

- Always run `svelte-kit sync` first. Without it, `svelte-check` can report stale results,
  including false "0 errors".
- Format with `npx prettier --write <files>` (tabs, single quotes, width 100).
- Don't disable a lint rule to get green. Fix the code. If a rule truly doesn't apply, disable it on
  that line with a reason (see the `{@html}` icons in `src/routes/(app)/+layout.svelte`).

## Security rules (most important)

`$lib/server/supabase-admin` (`supabaseAdmin`) uses the service role and **bypasses RLS**.

1. **Every query with `supabaseAdmin` must be scoped to `locals.user.org_id`**, either with
   `.eq('org_id', …)` or by first verifying the id with `$lib/server/guards`
   (`belongsToOrg`, `allBelongToOrg`).
2. **Never trust ids from forms or request bodies** (`visitId`, `technicianId`, product `id`…).
   Validate them against the org before writing. `hooks.server.ts` only validates **route params**.
3. Access control lives in `src/hooks.server.ts`, because layout `load` functions do **not** run
   for form actions or `+server` endpoints:
   - `(app)` routes and `/api/*` require a session.
   - Admin-only areas are listed in `ADMIN_ONLY`. Add new admin-only routes there, not in a `load`.
   - `[id]`, `[propertyId]`, `[planId]`, `[userId]` params are checked against the user's org.
     A new dynamic param needs an entry in `PARAM_TABLES` / `tableForParam` in
     `$lib/server/guards.ts`.
4. Prefer `locals.supabase` (respects RLS) when you don't need to bypass RLS.
5. When interpolating data into HTML strings (Google Maps InfoWindows, etc.), use
   `escapeHtml()` from `$lib/google-maps`. Customer data can contain HTML.
6. Verify org membership **before** calling `supabaseAdmin.auth.admin.*` (delete, update, ban).
   Those calls work on any user id in the project.

## Use the shared helpers (don't re-implement)

| Need                                                                    | Use                                                                                                                                                                        |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service-role client                                                     | `supabaseAdmin` from `$lib/server/supabase-admin`                                                                                                                          |
| Check an id belongs to the org                                          | `$lib/server/guards`                                                                                                                                                       |
| Change a visit's status/date/technician                                 | `updateVisit` / `updateVisits` from `$lib/server/visits`. They write `visit_logs`; never insert into `visit_logs` by hand                                                  |
| Generate recurring visits for a plan                                    | `generatePlanVisits` from `$lib/server/visits`                                                                                                                             |
| Xero access token                                                       | `getXeroToken` from `$lib/server/xero`                                                                                                                                     |
| "Today", add days, week, month                                          | `$lib/utils/dates` (`todayISO`, `addDays`, `dayOfWeek`, `weekOf`, `monthRange`)                                                                                            |
| Time / recurrence / capitalize / display dates                          | `$lib/utils/format` (`formatTime`, `formatRecurrence`, `capitalize`, `formatDate`, `formatDayLabel`)                                                                       |
| Distance between coordinates                                            | `kmBetween` from `$lib/utils/geo`                                                                                                                                          |
| Toggle a value in a Set held in `$state`                                | `toggled` from `$lib/utils/sets`                                                                                                                                           |
| Weekdays, recurrences, AU states, pool types, time slots, status styles | `$lib/constants`                                                                                                                                                           |
| Google Maps / Places                                                    | `loadGoogleMaps()`, `circleIcon()`, `latLng()`, `escapeHtml()` from `$lib/google-maps`. Never inject the Maps `<script>` yourself                                          |
| Water-test ranges, status, dosing, trend alerts                         | `$lib/water` (`WATER_PARAMS`, `waterStatus`, `dosingRecommendation`, `trendAlerts`)                                                                                        |
| Icons (chevrons, x, plus, check, edit, trash…)                          | `<Icon name="…" />` from `$lib/components/Icon.svelte`. Add new icons there instead of inlining `<svg>`                                                                    |
| Google Maps: map, directions, AU address parsing                        | `createMap()`, `openDirections()`, `parseAuAddress()` from `$lib/google-maps`                                                                                              |
| Status / technician colours                                             | `VISIT_STATUS_COLORS`, `visitStatusColor()`, `techColorMap()`, `UNASSIGNED_COLOR` in `$lib/constants`                                                                      |
| Team member status (active/away/deactivated)                            | `memberStatus()` from `$lib/utils/availability`                                                                                                                            |
| Browser upload to Supabase Storage                                      | `uploadPublicFile()` from `$lib/supabase/storage`                                                                                                                          |
| Invoice PDF / email link                                                | `downloadInvoicePdf()`, `invoiceMailto()` from `$lib/invoice`                                                                                                              |
| Generic UI                                                              | `DetailRows`, `ConfirmDeleteButton`, `SegmentedControl`, `CollapsibleSection`, `InvoiceStatusBadge`, `Spinner`, `XeroMark`, `WeekStrip`, `TechLegend` in `$lib/components` |
| Form inputs                                                             | `AuAddressFields`, `AddressInput`, `PasswordInput`, `WorkingDaysPicker` in `$lib/components/forms`                                                                         |
| Visit status pill                                                       | `<StatusBadge status={…} />`                                                                                                                                               |
| Create/edit forms                                                       | `FormCard` + `CustomerFields` / `PropertyFields` / `PlanFields` in `$lib/components/forms`                                                                                 |
| Form/button styles                                                      | `.form-label`, `.form-input`, `.btn-primary`, `.btn-secondary` (in `src/app.css`)                                                                                          |

If you need something that isn't here and will be used in more than one place, add it to the
matching `$lib` module instead of writing it inline in a route.

Keep route pages short: put each section of a page in a component under
`$lib/components/<area>/` (see `visits`, `route`, `team`, `customers`), and pure logic (no UI) in a
`$lib` module.

## Dates

- Dates are `'YYYY-MM-DD'` strings. Never use `new Date().toISOString()` to get "today". That's
  the UTC date, which is yesterday on Sydney mornings. Use `todayISO()` and `addDays()`.
- `dayOfWeek` / `preferred_day_of_week`: Monday = 0 … Sunday = 6.
  `users.working_days` uses 1 = Mon … 7 = Sun.

## Types

- Import `Database`, `Tables`, and JSON-column types (`ChemicalAdded`, `PoolEquipment`,
  `InvoiceLine`, `WaterParamKey`) from `$lib/database`, not from `database.types.ts`.
- After any schema change run `npm run db:types` (needs the Supabase CLI linked), then update the
  JSON-column overrides in `src/lib/database.ts` if needed.
- No `any`. Type data from `PageData` / `ActionData` / `QueryData`, and type external payloads
  (Xero, Google, request bodies) with an interface.
- Svelte 5 runes only (`$props`, `$state`, `$derived`, `$effect`). `page` from `$app/state` is not
  a store, so write `page.url`, not `$page.url`.
- `onMount` must be synchronous if it returns a cleanup function.

## Svelte specifics

- Every `{#each}` needs a key. Use the item's `id`, or the value for fixed lists of unique
  primitives, or the index when values can repeat. A duplicate key throws at runtime.
- Links use plain hrefs. The app has no `kit.paths.base`, so `svelte/no-navigation-without-resolve`
  is off on purpose.

## Server actions

- Return `fail(status, { error, ...submittedValues })` on validation errors so the form keeps what
  the user typed.
- Check the `error` of Supabase writes. Don't report success on a failed write.

## Git

- Small, focused commits. Keep formatting-only changes in their own commit.
- Run the checks above before committing.
