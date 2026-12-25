# ClearWave coding standards

The rules code in this repository follows. Every change is reviewed against them. Rules a check
already enforces (`any`, `{#each}` keys, `$page` on `$app/state`) live in the lint and type
configuration, not here.

## Security and data access

`supabaseAdmin` (`$lib/server/supabase-admin`) uses the service role and bypasses RLS.

- **Scope every service-role query to the user's org.** Each `supabaseAdmin` query filters on
  `locals.user.org_id` with `.eq('org_id', …)`, or first verifies the id with `$lib/server/guards`
  (`belongsToOrg`, `allBelongToOrg`). Prefer `locals.supabase`, which respects RLS, when bypassing
  RLS isn't needed. `tests/org-scope.test.ts` fails on a query that mentions neither `org_id`, a
  route param (hooks already checked it) nor `locals.user.id`. When a query is safe some other way,
  say why on the line above with `// org-scope-ok: <reason>`. _(#1, 25e6100, #14)_
- **Never trust ids from forms or request bodies.** Ids such as `visitId`, `technicianId` or a
  product `id` are validated against the org before any write. `hooks.server.ts` only validates
  route params. _(#1)_
- **Access control lives in `src/hooks.server.ts`.** Layout `load` functions don't run for form
  actions or `+server` endpoints, so a check placed there leaves those open. `(app)` routes and
  `/api/*` require a session; admin-only areas go in `ADMIN_ONLY`; a new dynamic route param needs
  an entry in `PARAM_TABLES` / `tableForParam` in `$lib/server/guards.ts`. _(#1)_
- **Hiding a control in the UI doesn't restrict it.** An admin-only form action on a page
  technicians can open goes in `ADMIN_ONLY_ACTIONS`; a server path that changes visits lets a
  technician act only on visits assigned to them. _(#8)_
- **Verify org membership before `supabaseAdmin.auth.admin.*`.** Delete, update and ban work on any
  user id in the project. _(#1, deleteTechnician)_
- **Take `org_id` from `locals.user`,** not from a row that may be null. _(#4)_
- **Escape data interpolated into HTML strings** (Google Maps InfoWindows and similar) with
  `escapeHtml()` from `$lib/google-maps`. Customer names and addresses can contain HTML; unescaped,
  they run in the browser of whoever opens the map. _(8c8212a)_

## Dates

- **"Today" is never `new Date().toISOString()`.** That is the UTC date, which is yesterday on
  Sydney mornings. Use `todayISO()` and `addDays()` from `$lib/utils/dates`. _(1cb42df, #3)_

## Data integrity

- **Visit status, date and technician change only through `updateVisit` / `updateVisits`**
  (`$lib/server/visits`). They write `visit_logs` with the visit's real previous values read from
  the database; never insert into `visit_logs` by hand or take previous values from hidden form
  inputs. _(#2)_
- **Check the `error` of every Supabase write.** Don't report success on a failed write.
- **Validation errors keep what the user typed:** return
  `fail(status, { error, ...submittedValues })`. _(#3, property form lost pool type and volume)_

## Svelte

- **`onMount` is synchronous when it returns a cleanup function.** An async `onMount` returns a
  promise, so the cleanup never runs. _(#4, reset-password auth subscription)_
- **Read browser-only state (URL query params, `window`) in `onMount`,** not during render, to
  avoid SSR/hydration mismatches. _(e887d50)_
- **`{#each}` keys are unique.** Use the item's `id`, the value for fixed lists of unique
  primitives, or the index when values can repeat. A duplicate key throws at runtime. _(e60bc8b)_

## Reuse

- **Use the shared `$lib` helpers instead of re-implementing them** (see the table in `CLAUDE.md`).
  Copies drift: hand-rolled Maps loaders injected the script several times, and hand-written status
  badges showed cancelled visits as pending. Something new used in more than one place goes into
  the matching `$lib` module. _(8c8212a, #2, #3)_

## Maintaining this file

A defect class enters `CODING_STANDARDS.md` only when it appeared in a review finding the author
fixed, a fix commit, a cleanup that removed it across the codebase, or a solution record, and no
check covers it. State the class as a condition in a few sentences that stay true without naming
volatile numbers or symbols, and group rules by area. Update this file when a change establishes or
retires a rule.
