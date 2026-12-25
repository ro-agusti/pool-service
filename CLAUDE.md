# ClearWave: instructions for Claude

SvelteKit 2 + Svelte 5 (runes) + Supabase + Tailwind v4. Multi-tenant: every row belongs to an
organization (`org_id`). Users are `admin` or `technician`. Business timezone: `Australia/Sydney`.

## Before you finish any change

Run all four and fix what they report. Don't hand back work that fails them:

```sh
npx svelte-kit sync && npx svelte-check --tsconfig ./tsconfig.json   # 0 errors
npm run lint                                                         # prettier + eslint, exit 0
npm test                                                             # vitest
npx vite build
```

- Always run `svelte-kit sync` first. Without it, `svelte-check` can report stale results,
  including false "0 errors".
- Format with `npx prettier --write <files>` (tabs, single quotes, width 100).
- Don't disable a lint rule to get green. Fix the code. If a rule truly doesn't apply, disable it on
  that line with a reason: `// eslint-disable-next-line <rule> -- <why>`.

## Coding standards and review

- `CODING_STANDARDS.md` holds the rules code here follows (org scoping with `supabaseAdmin`,
  untrusted ids, access control in `hooks.server.ts`, dates, visit changes, Svelte pitfalls). Read
  it before writing or reviewing code, and update it when a change establishes or retires a rule.
- `REVIEW.md` holds how code review behaves here. Read it before reviewing code, and update it when
  the team changes what review flags or how it rates severity.

## No comments

Don't write comments in code (`//`, `/* */`, `/** */`, `<!-- -->`). Say it with names, types and
small functions instead. The only exception is a directive a tool reads, such as
`// svelte-ignore …` or `// eslint-disable-next-line … -- …`.

## Use the shared helpers (don't re-implement)

| Need                                                                    | Use                                                                                                                                                                                         |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service-role client                                                     | `supabaseAdmin` from `$lib/server/supabase-admin`                                                                                                                                           |
| Check an id belongs to the org                                          | `$lib/server/guards`                                                                                                                                                                        |
| Technician names by id (org-scoped)                                     | `technicianNames(orgId, ids)` from `$lib/server/technicians`                                                                                                                                |
| Change a visit's status/date/technician                                 | `updateVisit` / `updateVisits` from `$lib/server/visits`. They write `visit_logs`; never insert into `visit_logs` by hand                                                                   |
| Generate recurring visits for a plan                                    | `generatePlanVisits` from `$lib/server/visits`                                                                                                                                              |
| Change a plan's technician / schedule, or remove its upcoming visits    | `reassignPlan`, `moveUpcomingPlanVisits` (technician only, keeps hand-made changes), `regeneratePlanVisits` (new day/time/recurrence), `deleteUpcomingPlanVisits` from `$lib/server/visits` |
| Xero access token                                                       | `getXeroToken` from `$lib/server/xero`                                                                                                                                                      |
| Xero API call / find or create a contact                                | `xeroRequest`, `findOrCreateXeroContact` from `$lib/server/xero`                                                                                                                            |
| Xero customer contacts (slow: on demand, not in a load)                 | `fetchXeroCustomers` from `$lib/server/xero`                                                                                                                                                |
| "Today", add days, week, month                                          | `$lib/utils/dates` (`todayISO`, `addDays`, `dayOfWeek`, `weekOf`, `monthRange`)                                                                                                             |
| Time / recurrence / capitalize / display dates                          | `$lib/utils/format` (`formatTime`, `formatRecurrence`, `capitalize`, `formatDate`, `formatDayLabel`)                                                                                        |
| Distance between coordinates                                            | `kmBetween` from `$lib/utils/geo`                                                                                                                                                           |
| Toggle a value in a Set held in `$state`                                | `toggled` from `$lib/utils/sets`                                                                                                                                                            |
| Weekdays, recurrences, AU states, pool types, time slots, status styles | `$lib/constants`                                                                                                                                                                            |
| Google Maps / Places                                                    | `loadGoogleMaps()`, `circleIcon()`, `latLng()`, `escapeHtml()` from `$lib/google-maps`. Never inject the Maps `<script>` yourself                                                           |
| Water-test ranges, status, dosing, trend alerts                         | `$lib/water` (`WATER_PARAMS`, `waterStatus`, `dosingRecommendation`, `trendAlerts`)                                                                                                         |
| Route page "What should I do next?" rules                               | `nextStep()` from `$lib/next-step`                                                                                                                                                          |
| Icons (chevrons, x, plus, check, edit, trash…)                          | `<Icon name="…" />` from `$lib/components/Icon.svelte`. Add new icons there instead of inlining `<svg>`                                                                                     |
| Google Maps: map, directions, AU address parsing                        | `createMap()`, `openDirections()`, `parseAuAddress()` from `$lib/google-maps`                                                                                                               |
| Status / technician colours                                             | `VISIT_STATUS_COLORS`, `visitStatusColor()`, `techColorMap()`, `UNASSIGNED_COLOR` in `$lib/constants`                                                                                       |
| Team member status (active/away/deactivated)                            | `memberStatus()` from `$lib/utils/availability`                                                                                                                                             |
| Browser upload to Supabase Storage                                      | `uploadPublicFile()` from `$lib/supabase/storage`                                                                                                                                           |
| Invoice PDF / email link                                                | `downloadInvoicePdf()`, `invoiceMailto()` from `$lib/invoice`                                                                                                                               |
| Generic UI                                                              | `DetailRows`, `ConfirmDeleteButton`, `FormError`, `SegmentedControl`, `CollapsibleSection`, `InvoiceStatusBadge`, `Spinner`, `XeroMark`, `WeekStrip`, `TechLegend` in `$lib/components`     |
| Form inputs                                                             | `AuAddressFields`, `AddressInput`, `PasswordInput`, `WorkingDaysPicker` in `$lib/components/forms`                                                                                          |
| Visit status pill                                                       | `<StatusBadge status={…} />`                                                                                                                                                                |
| Create/edit forms                                                       | `FormCard` + `CustomerFields` / `PropertyFields` / `PlanFields` in `$lib/components/forms`                                                                                                  |
| Form/button styles                                                      | `.form-label`, `.form-input`, `.btn-primary`, `.btn-secondary` (in `src/app.css`)                                                                                                           |

If you need something that isn't here and will be used in more than one place, add it to the
matching `$lib` module instead of writing it inline in a route.

Keep route pages short: put each section of a page in a component under
`$lib/components/<area>/` (see `visits`, `route`, `team`, `customers`), and pure logic (no UI) in a
`$lib` module.

## Dates

- Dates are `'YYYY-MM-DD'` strings. Use `todayISO()` and `addDays()` for "today" and offsets.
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

## Svelte specifics

- Links use plain hrefs. The app has no `kit.paths.base`, so `svelte/no-navigation-without-resolve`
  is off on purpose.

## Git

- Small, focused commits. Keep formatting-only changes in their own commit.
- Run the checks above before committing.

## Knowledge and reports

- `docs/solutions/` holds documented solutions to past problems (bugs, best practices, workflow
  patterns), organized by category with YAML frontmatter (`module`, `tags`, `problem_type`).
  It's relevant when implementing or debugging in an area it already covers.
- After a solved, verified problem, offer once to invoke the `ce-compound` skill at the completion
  checkpoint when the work corrected a wrong belief about how something behaves: an approach that
  failed, a review finding that exposed a real defect, or an assumption, document, or first
  diagnosis that turned out wrong. A naming, style, or preference change does not count. Work that
  went as first planned does not need the offer. Do not judge whether the lesson deserves a
  document: `ce-compound` decides whether it qualifies and what holds it (a test, a lint rule, a
  coding standard, or a learning), and writes nothing when nothing qualifies. Offer at the
  checkpoint so what it writes can ship in the PR that produced it, and only where the repository
  treats captured learnings as tracked, committed knowledge.
- Write every report, summary, or handoff to the user through the `ce-noslop` skill. This applies
  when you are the top-level agent writing to the user, not when you are a subagent reporting to
  its caller. Do not apply it to code, config, verbatim quotes, or text the user asked to post as
  written.
