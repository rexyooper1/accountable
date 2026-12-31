# Plan: the Accountable MVP

Builds `docs/spec.md` (requirement numbers below refer to it) to meet the success criteria in `docs/intent.md`. The look is mockup B · Focus plus the brand skill. No application code exists yet, so almost every file is new.

## Files that change

**Repo root**
- `package.json`, `package-lock.json`: npm workspace for `frontend/`; scripts `dev`, `test`, `seed`
- `pyproject.toml`, `uv.lock`, `.python-version`: backend dependencies, Python pinned to 3.12
- `playwright.config.ts`: installed Chrome, spare ports, its own database
- `docs/STATUS.md`: how to install and run (R1.7), and a dated entry per phase

**Backend, `backend/`**
- `app/main.py`: the app, routers, create and seed on first start
- `app/db.py`: engine, tables, indexes, foreign keys on for every connection
- `app/clock.py`: the one source of "today" and "now", so tests can fix the date
- `app/schemas.py`: request and response models, plain-word validation messages
- `app/services/deals.py`: every R7 rule and board positions, used by both the form and the board
- `app/services/timeline.py`, `app/services/dashboard.py`: merged timelines; the R9 figures
- `app/routers/`: `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`
- `app/seed.py`: sample data
- `tests/`: `conftest.py` and one test file per area listed in Proof

**Frontend, `frontend/`**
- `package.json`, `tsconfig.json`, `vite.config.ts` (with the `/api` proxy), `index.html`
- `src/main.tsx`, `src/App.tsx`: providers and routes
- `src/styles/`: brand tokens, global styles, bundled fonts
- `src/api/`: typed client, and query and mutation hooks per record
- `src/lib/`: money, dates, stages, late and overdue logic, board moves and totals
- `src/components/`: the spec's shared components (`AppShell`, `DataTable`, `ConfirmDelete`, `Timeline` and the rest)
- `src/features/`: `organizations/`, `contacts/`, `deals/`, `activities/`, `pipeline/`, `dashboard/`, each with its pages and forms
- Unit tests sit beside the code as `*.test.ts(x)`

**End to end, `e2e/`**
- One spec file per flow listed in Proof, plus shared helpers

**Left alone:** `README.md`, `course/`, `community_contributions/`, `docs/mockups/`.

## Order of work

Within each phase: write the failing tests, build until they pass, check any screens by eye, update `docs/STATUS.md`, commit. A phase starts only when the one before it is green.

Each phase lists the spec requirements it works on. **Completes** means nothing is left to build for that requirement after this phase. **Starts** means part of it is built here and a later phase completes it.

### Phase 1. Skeleton

Goal: one command runs the app and one command tests it, before there is anything to break.

1. Set up the npm workspace and the `uv` project, with Python pinned to 3.12.
2. Build a minimal FastAPI app with a health check, and a minimal React page at `/` that calls it through the `/api` proxy.
3. Make `npm run dev` start both and print the one address to open. Stop with a clear message if port 5173 or 8000 is taken.
4. Set up pytest, Vitest and Playwright with one small test each. Playwright starts the app on spare ports with its own database file.
5. Make `npm test` run all three and fail if any of them fails.
6. Write the first install and run instructions in `docs/STATUS.md`.

- **Completes:** R1.6
- **Starts:** R1.1, R1.7
- **Done when:** `npm run dev` and `npm test` both work from a clean clone, and breaking any one of the three tests makes `npm test` fail.

### Phase 2. Data and rules

Goal: every business rule works and is tested before any screen depends on it. Uses the answers in Risks.

1. Create the four tables with their indexes, the "exactly one of contact or deal" check, and foreign keys switched on for every connection.
2. Prove the delete rules: unlinking for organizations, removing activities for contacts and deals.
3. Write the request models with plain-word messages for each field, and `clock.py` for today's date.
4. Build stage changes in `services/deals.py`: usual probability, remembered close date, contact becomes a customer, stage-change entry.
5. Build board positions in the same file: insert at the top, move within a column, move across columns, renumber without gaps.
6. Make each stage change and its side effects one transaction, so a failure leaves nothing half done.

- **Completes:** R4.2, R4.3, R4.4, R7.1, R7.2, R7.2a, R7.4, R7.5, R7.6
- **Starts:** R2.1, R2.2, R2.3, R2.4, R2.5, R6.6, R7.3, R8.3
- **Done when:** the backend tests for validation, deleting, stage changes, close dates, winning and positions in Proof all pass.

### Phase 3. API and sample data

Goal: the backend is finished, with realistic data behind every endpoint the screens need.

1. Build the organization, contact and deal endpoints, including linked counts, the late flag, expected revenue and the delete-impact counts.
2. Build the move endpoint on top of `services/deals.py`.
3. Build the activity endpoints and both timelines. Refuse to create, edit or delete stage-change entries by hand.
4. Build the dashboard endpoint: summary figures, 12 months of results, stage totals, funnel, recent activity and follow-ups.
5. Write the sample data, with dates relative to today and a believable stage history for each deal.
6. Fill a new database on first start, leave an existing one alone, and add `npm run seed` as the reset.

- **Completes:** R1.3, R1.4, R1.5, R2.4, R7.7, R7.8, R9.9, R10.1, R10.2, R10.3, R10.4, R10.5, R10.6
- **Starts:** R4.1, R4.5, R5.1, R5.2, R5.3, R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R8.4, R9.2, R9.3, R9.4, R9.5, R9.6, R9.7, R9.8
- **Done when:** the timeline, dashboard, follow-up, seed and startup tests in Proof pass, and a change is still there after a backend restart.

### Phase 4. App shell and records

Goal: all three kinds of record can be managed from the browser.

1. Add the brand colors, bundled fonts, sidebar and page header, with the five sections and their routes.
2. Build the shared parts: money and date formatting, badges, `DataTable` with search and sorting, form dialogs, `ConfirmDelete`, toasts, empty and error states.
3. Build Organizations end to end: table, form, delete, record page. Check it by eye before copying the pattern.
4. Build Contacts, adding the status filter, the email check and the link to their organization.
5. Build Deals, adding the late mark, the probability that follows the stage, and the contact picker with the organization's own contacts first.
6. Write the end-to-end tests for adding, searching, sorting, editing and deleting each kind of record.

- **Completes:** R2.1, R2.2, R2.3, R3.1, R3.2, R3.3, R3.4, R3.5, R3.6, R3.7, R4.1, R5.1, R5.4, R7.3, R7.3a
- **Starts:** R1.2, R2.5, R5.2, R5.3, R11.3
- **Done when:** each kind of record can be added, found, sorted, edited and deleted in the browser, and every change survives a refresh.

### Phase 5. Activities and timelines

Goal: contact and deal pages tell the whole story of what happened and what is next.

1. Build the `Timeline`: newest first, an icon per type, and each deal activity on a contact's page labelled with its deal.
2. Build the activity form: type, description, date and time set to now, optional follow-up date, messages beside the fields.
3. Add edit and delete to each entry, asking before deleting. Stage-change entries show neither.
4. Add the follow-up line: its date, an overdue mark, and a tick box that can be undone.
5. Put the timeline on the contact and deal pages, and refresh it after any change to the deal.

- **Completes:** R2.5, R4.5, R5.2, R5.3, R6.1, R6.2, R6.3, R6.4, R6.5, R6.6
- **Starts:** none
- **Done when:** an activity logged on a deal appears on the deal and on its main contact, and changing the main contact moves it to the new one.

### Phase 6. Pipeline board

Goal: the board from mockup B, where a dropped card stays exactly where it was put.

1. Build the layout without dragging: the totals panel and share bar, four wide open columns with full cards, and narrow Won and Lost columns with compact cards.
2. Write the move and totals logic as plain functions in `src/lib/`, tested without a browser.
3. Add dragging within and across columns, including into an empty column. A plain click still opens the deal.
4. Update the card and totals at once, then save. If saving fails, put the card back and show a message.
5. Add "Add deal" to all six columns, with the stage already chosen and the new card at the top.
6. Add keyboard moves, then the end-to-end drag tests.

- **Completes:** R8.1, R8.2, R8.3, R8.4, R8.5, R8.6, R8.7
- **Starts:** none
- **Done when:** the board tests in Proof pass, and a card dropped in the middle of a column is in the same place after a refresh.

### Phase 7. Dashboard

Goal: the landing page from mockup B, showing figures already proven in phase 3.

1. Build the revenue panel: the summary figures, the change on last month, and the 12-month line chart.
2. Build the open pipeline band: the stacked bar, four stage tiles and the link to the board.
3. Build the funnel beside the won and lost bars, with exact figures in the tooltips.
4. Build follow-ups, split into Overdue and Coming up. A ticked one stays, struck through, until the dashboard is next opened.
5. Build recent activity, with each entry linking to its contact or deal.
6. Load fresh figures each time the dashboard opens, then write the end-to-end test that wins a deal and sees the figures change.

- **Completes:** R1.1, R9.1, R9.2, R9.3, R9.4, R9.5, R9.6, R9.7, R9.8, R9.10
- **Starts:** none
- **Done when:** the figures on screen match the API for the sample data, and winning a deal or logging a follow-up shows the next time the dashboard opens.

### Phase 8. Finish

Goal: prove the whole app works for a real person, and fix what doesn't.

1. Load 3,000 of each record into a separate database. Time each screen and search, and fix anything slow.
2. Disconnect from the internet and use every screen, to prove that nothing is fetched from outside.
3. Check every screen at 1280 px and 1440 px against mockup B and the brand.
4. Run the full test suite from a clean clone, following only `docs/STATUS.md`, and correct the instructions where they fall short.
5. Use every section and action by hand in a real browser, watching the console. Turn each bug found into a failing test, then fix it.

- **Completes:** R1.2, R1.7, R11.1, R11.2, R11.3, R11.4
- **Starts:** none
- **Done when:** everything in Proof is ticked.

### Added after the phases

- **Organization timeline (2026-12-31):** the activities of an organization's contacts and deals on its page, from `GET /organizations/{id}/timeline`. Completes R6.3a and the timeline in R5.1.
- **Second review (2026-12-31):** dates need a full year (R2.3a), a follow-up given a new date is to do again (R6.5), and the rules in Risks are part of the spec (R7.2a, R7.3).

### Traceability check

Every requirement in the spec, and the phase that completes it:

- **R1 Running it:** R1.6 in phase 1; R1.3 to R1.5 in phase 3; R1.1 in phase 7; R1.2 and R1.7 in phase 8
- **R2 Records and fields:** R2.3a added after the phases; R2.4 in phase 3; R2.1 to R2.3 in phase 4; R2.5 in phase 5
- **R3 Tables:** all in phase 4
- **R4 Deleting:** R4.2 to R4.4 in phase 2; R4.1 in phase 4; R4.5 in phase 5
- **R5 Record pages:** R5.1 (its timeline added after the phases) and R5.4 in phase 4; R5.2 and R5.3 in phase 5
- **R6 Activities and timelines:** all in phase 5, except R6.3a, added after the phases
- **R7 Deal rules:** R7.1, R7.2, R7.2a and R7.4 to R7.6 in phase 2; R7.7 and R7.8 in phase 3; R7.3 and R7.3a in phase 4
- **R8 Pipeline board:** all in phase 6
- **R9 Dashboard:** R9.9 in phase 3; the rest in phase 7
- **R10 Sample data:** all in phase 3
- **R11 Quality:** all in phase 8

## Risks

**Technical**
- **Drag and drop is the hardest part.** Places can drift between the screen and the database. The server renumbers whole columns in one transaction, and the screen's move logic is a plain function tested without a browser.
- **The form and the board could follow different rules.** Both go through `services/deals.py`; tests run the same stage changes through both endpoints.
- **Dates near midnight.** A UTC "today" would mark deals late a day early or late. Use the computer's local date everywhere, from `clock.py`, and send dates as plain dates.
- **Money rounding.** SQLite has no true decimal type, so sums can pick up stray fractions. Round totals to cents in the backend and test with cents.
- **Ticked follow-ups vanishing.** A background refresh would drop a just-ticked item that R9.8 says must stay. The page remembers ticked items until the dashboard is next opened.
- **Thousands of rows with no paging.** If the speed check in phase 8 is slow, show only the visible rows with TanStack Virtual.
- **Mac and Windows.** Work happens on Linux. Scripts avoid shell-specific syntax, but the other two stay unproven until someone runs them there.
- **Python version.** This machine's default is 3.14; the stack says 3.12. `uv` uses the pinned version and may download it on first install.
- **Tests touching real data.** Tests always set `ACCOUNTABLE_DB_PATH`, and refuse to run against the default file.

**Gaps in the spec: all settled as proposed, and now in the spec (R7.2a, R7.3, R8.4, R8.6)**
- **A deal created directly as Won or Lost with no close date** would be missing from the monthly figures. Proposed: its close date becomes today.
- **A deal created directly as Won:** R7.5 only covers deals that *move* to Won. Proposed: its main contact becomes a customer too.
- **A stage changed in the form:** the spec doesn't say where the card lands. Proposed: the top of its new column, like a new deal.
- **Mockup B differs from the spec on Won and Lost.** The spec wins: both columns keep "Add deal" (R8.6) and show expected revenue (R8.4).

## Proof

**Backend unit tests (pytest, a fresh database and a fixed today)**
- [x] Validation: each required field, bad email, negative value, probability outside 0 to 100, activity with both or neither of contact and deal
- [x] Deleting: organization unlinks, contact and deal remove their own activities, a contact's deals are kept, delete-impact counts are right
- [x] Stage changes: usual probability for all six stages, hand-set probability kept until the stage changes, same results through form and board
- [x] Close dates: open to Won and to Lost, Won to Lost, back to open with and without a remembered date
- [x] Winning makes the main contact a customer; reopening leaves the status alone; a deal with no contact can still be won
- [x] Positions: up, down, across columns, into an empty column, first and last place, new deal at the top
- [x] Timelines: newest first, a deal's activities follow its current main contact, an organization's joins its contacts' and deals', stage-change entries can't be created, edited or deleted by hand
- [x] Dashboard: every figure against a small known data set, months with nothing, win rate with no closed deals, funnel for lost, reopened and skipped-stage deals
- [x] Follow-up edges: yesterday, today, day 14, day 15, done
- [x] Seed: counts, every stage and status, late deals, consistent stage history, same data on each run for the same day
- [x] Startup: a new database is seeded; an existing one is left untouched

**Frontend unit tests (Vitest, Testing Library)**
- [x] Money (with and without cents, compact) and date formatting
- [x] Late and overdue logic, including today itself
- [x] Deal form: a new stage fills in its probability, which can be overridden; contact picker order
- [x] Forms: messages beside the field, and nothing saved while invalid
- [x] Table: search, sort both ways, empty state
- [x] Board: totals after a move, Won and Lost left out of open totals, rollback when saving fails
- [x] Follow-up stays struck through after ticking, and can be undone

**End-to-end tests (Playwright, installed Chrome, seeded test database)**
- [x] The app opens on the dashboard, with data in all five sections
- [x] Organizations, contacts and deals: add, search, sort, edit, delete with the right confirm text, still correct after a refresh
- [x] Contacts filter by status; record pages link to each other
- [x] Board: drag across and within columns, refresh, same place; move a card by keyboard; add a deal in a column; a failed save puts the card back with a message
- [x] Win a deal: close date is today, contact becomes a customer, dashboard changes; then reopen it and the old date returns
- [x] Log an activity with a follow-up on a deal: it shows in both timelines and on the dashboard, and can be ticked done there
- [x] An organization's timeline shows an activity logged on one of its deals and one on a contact, each linked
- [x] Changes survive an app restart; the reset command restores the sample data
- [x] No console errors and no requests to other sites on any page

**By hand, before calling it done**
- [x] `npm test` passes from a clean clone, following only `docs/STATUS.md`
- [x] With 3,000 of each record, screens open and searches respond with no noticeable delay
- [x] Every section and action used in a real browser, each screen compared with mockup B and the brand at 1280 px and 1440 px
