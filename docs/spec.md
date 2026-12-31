# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that can be built from. The stack is in `docs/TECH_STACK.md`; the look follows the brand skill (`.claude/skills/brand/SKILL.md`), which takes priority over general design guidance.

## Concerns

The intent left these points open. All eight are now decided; each requirement that depends on one names its concern.

1. **Close date when a deal leaves Won or Lost. Decided:** the deal gets back the expected close date it had before it was won or lost, so a move made by mistake is fully undone. If it had none, it goes back to having none. A deal created as Won or Lost keeps the date it has. See R7.6.
2. **What "reaches a stage" means in the funnel. Decided:** the funnel uses the stage-change entries the app already logs (R6.6). A deal counts at its furthest stage reached and at every stage before it. Won deals count at every stage up to Won; Lost deals count up to the furthest open stage they reached, so the funnel shows where deals drop out. See R9.6.
3. **Stage-change entries in the timeline. Decided:** they are created by the app, can't be edited or deleted by hand, have no follow-up, and are deleted with their deal. Keeping them locked also keeps the funnel (concern 2) accurate. See R6.6.
4. **"Coming up" follow-ups. Decided:** the dashboard shows every overdue follow-up, plus those due in the next 14 days, overdue first. Done ones are hidden. See R9.8.
5. **A deal's main contact from another organization. Decided:** the deal form lists the deal's organization's contacts first, then everyone else, and any contact can be chosen.
6. **A deal's activities in its contact's timeline. Decided:** worked out when the timeline is read, so if a deal's main contact changes, the deal's activities move to the new contact's timeline.
7. **Fonts offline. Decided:** the brand fonts come from Google Fonts, but the app must work without internet, so we bundle them through the `@fontsource` npm packages instead of linking to Google.
8. **Six stages, five brand colors. Decided:** the four open stages use Sea Green, Marigold, Coral and Cerulean in that order, following the brand order; Won is Midnight and Lost is Raspberry, the brand's fifth color. Raspberry is also used for things that need attention (late deals, overdue follow-ups).

## Requirements

Numbered so the plan and tests can refer to them.

### R1. Running it

- R1.1 `npm run dev` at the repo root starts the backend and frontend together on Mac, Linux and Windows. It prints one URL to open (`http://localhost:5173`), which lands on the dashboard.
- R1.2 No internet connection is needed once dependencies are installed: no CDN fonts, scripts or images.
- R1.3 On first start, if the database file doesn't exist, it's created and filled with the sample data.
- R1.4 `npm run seed` deletes all data and reloads the sample data.
- R1.5 Every change is saved to the database at once and is still there after a browser refresh and an app restart.
- R1.6 `npm test` runs the frontend unit tests, backend unit tests and Playwright end-to-end tests, starting the app itself, against a test database of its own. It fails if any test fails.
- R1.7 `docs/STATUS.md` says how to install and run the app.

### R2. Records and fields

| Record | Fields | Required |
|---|---|---|
| Organization | name, website, industry, notes | name |
| Contact | name, email, phone, job title, organization, status (lead, qualified, customer) | name |
| Deal | name, organization, main contact, stage, value (USD), probability of close (0–100%), close date, position on the board | name, stage, value, organization |
| Activity | type (note, call, email), contact or deal, description, date and time, follow-up date, done | type, description, date |

- R2.1 A new contact's status is lead unless chosen otherwise.
- R2.2 An email, when given, must look like an email address. The form says so next to the field and won't save.
- R2.3 Value is a whole or decimal number of US dollars, zero or more.
- R2.3a Dates need the year in full. A year typed with two digits (which a date field turns into the year 27) is refused, with a message next to the field.
- R2.4 An activity belongs to exactly one contact or one deal.
- R2.5 Missing required fields are shown next to the field, in plain words ("Enter a name"), and the form won't save.

### R3. Tables

Organizations, Contacts and Deals each have a table with:

- R3.1 A search box that filters rows as you type, across the visible text columns.
- R3.2 Sortable columns: click a heading to sort ascending, again for descending.
- R3.3 An "Add" button that opens the record's form.
- R3.4 Edit and delete on each row. Clicking a row opens the record's page.
- R3.5 No paging. The table stays quick with a few thousand rows.
- R3.6 Contacts has a status filter: All, Lead, Qualified, Customer.
- R3.7 A deal still open after its close date is marked late in the Deals table.

Columns:

- Organizations: name, industry, website, number of contacts, number of open deals, open pipeline value.
- Contacts: name, status, organization, job title, email, phone.
- Deals: name, organization, main contact, stage, value, probability, expected revenue, close date.

### R4. Deleting

- R4.1 Deleting asks first, in a dialog that names the record and says what happens to linked records, with counts. For example: "Delete Northwind Traders? Its 4 contacts and 2 deals will be kept, with no organization."
- R4.2 Deleting an organization keeps its contacts and deals, which then have no organization.
- R4.3 Deleting a contact deletes the activities logged on that contact. Deals with them as main contact are kept, with no main contact.
- R4.4 Deleting a deal deletes the activities logged on that deal, including its stage-change entries.
- R4.5 Deleting an activity asks first too.

### R5. Record pages

- R5.1 Organization page: its details, its contacts and its deals, each as a short table with links, and its timeline.
- R5.2 Contact page: their details, a link to their organization, their deals, and their timeline.
- R5.3 Deal page: its details (stage, value, probability, expected revenue, close date, organization, main contact) and its timeline.
- R5.4 Each page has Edit and Delete for the record itself.

### R6. Activities and timelines

- R6.1 From a contact or deal page you can log an activity: type, description, date and time (default now) and an optional follow-up date.
- R6.2 A timeline lists entries newest first, by date and time.
- R6.3 A contact's timeline shows the activities logged on them and those logged on deals where they're the main contact, each labelled with its deal. This is worked out when the timeline is read, so if a deal's main contact changes, its activities move to the new contact's timeline. **(concern 6)**
- R6.3a An organization's timeline shows the activities logged on its contacts and on its deals, each linking to that contact or deal. A deal counts by its own organization, not its main contact's. Follow-ups can be ticked there, but activities are logged, edited and deleted on the contact's or deal's page.
- R6.4 Activities can be edited and deleted from a contact's or deal's timeline.
- R6.5 A follow-up shows its date, whether it's overdue, and a tick box to mark it done (and undo it). Changing its date makes it a follow-up still to be done, even if the old one was ticked.
- R6.6 When a deal changes stage, by drag or by the form, a stage-change entry "Moved from Proposal to Negotiation" is added to its timeline with the current time. It can't be edited or deleted by hand and has no follow-up. **(concern 3)**

### R7. Deal rules

- R7.1 Usual probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- R7.2 A new deal takes its stage's usual probability unless one is entered.
- R7.2a A deal created as Won or Lost with no close date gets today as its close date, so that it counts in the monthly figures. Creating a deal as Won also makes its main contact a customer.
- R7.3 When a deal changes stage it takes the new stage's usual probability. In the form, choosing a new stage fills in that probability, which can be changed before saving. A probability set by hand is kept until the stage changes. A deal whose stage is changed in the form goes to the top of its new column on the board.
- R7.3a In the deal form, the main contact picker lists the deal's organization's contacts first, then everyone else. Any contact can be chosen, including one at another organization or with none. **(concern 5)**
- R7.4 When a deal moves from an open stage to Won or Lost, the app remembers its expected close date, and its close date becomes today. It can still be edited. Moving between Won and Lost sets the close date to today again but keeps the remembered date.
- R7.5 When a deal moves to Won, its main contact's status becomes customer.
- R7.6 A Won or Lost deal can be moved back to an open stage. It takes that stage's probability, and its close date goes back to the expected close date remembered in R7.4. If it had no close date while it was open, it has none again. If it was created as Won or Lost, the close date stays as it is. Its contact's status is unchanged.
- R7.7 A deal is late when its stage is open and its close date is before today.
- R7.8 Expected revenue of a deal is value × probability. Open totals count only deals in New, Qualified, Proposal and Negotiation.

### R8. Pipeline board

- R8.1 Six columns, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Won and Lost look different from the open columns.
- R8.2 Each card shows the deal name, organization, value, probability, close date and main contact, and is marked when late. Won and Lost use compact cards with only the deal name, value and close date. Clicking a card opens the deal.
- R8.3 Drag a card to another column to change its stage (with R7's rules), or within a column to change its place. It stays exactly where it was dropped, after a refresh too.
- R8.4 The board header shows the count, total value and expected revenue of all open deals. Each column header shows its own count, total value and expected revenue.
- R8.5 Totals update the moment a card is dropped, before the server replies. If saving fails, the card goes back and a message says so.
- R8.6 Each column has an "Add deal" button that opens the deal form with that stage set. The new deal goes at the top of the column.
- R8.7 The board can be used by keyboard too (the drag library's keyboard support).

### R9. Dashboard

- R9.1 The dashboard is the landing page (`/`).
- R9.2 Summary figures: revenue won this month, open pipeline value, expected revenue, win rate over the last 12 months (won ÷ (won + lost)), and the number of overdue follow-ups.
- R9.3 Line chart: revenue won per month, for the last 12 months ending with the current month.
- R9.4 Bar chart: deals won and deals lost per month, same 12 months.
- R9.5 Pipeline visual: the open value and expected revenue at each open stage, as a horizontal stacked bar or a set of bars in stage colors.
- R9.6 Sales funnel: value reaching each stage, New to Won. A deal's furthest stage is the latest in the order New, Qualified, Proposal, Negotiation, Won among its current stage and every stage named in its stage-change entries (Lost doesn't count as a stage reached). The deal's value counts at that stage and every stage before it, so a deal created straight into Proposal also counts at New and Qualified. Deals in any state, open, won or lost, are included. **(concern 2)**
- R9.7 Recent activity: the 10 latest timeline entries of any kind, including stage changes, each linking to its contact or deal.
- R9.8 Follow-ups: every follow-up not yet done that is overdue or due in the next 14 days, overdue first, then by date. Each links to its contact or deal and has a tick box to mark it done there. One ticked done stays in the list, struck through, until the dashboard is next opened, so it can be undone. **(concern 4)**
- R9.9 Months are grouped by a won or lost deal's close date. Months with nothing show as zero.
- R9.10 The figures are fresh whenever the dashboard is opened, so a deal just won or a follow-up just logged shows straight away.

### R10. Sample data

- R10.1 About 15 organizations across at least 6 industries, 40 contacts at every status, 30 deals and 80 activities.
- R10.2 Deals at every stage: won and lost deals spread over the past 12 months, open deals due in the coming months, and 3 or 4 open deals running late.
- R10.3 Activities spread over the past months, with several follow-ups overdue and several due in the next two weeks, and some done.
- R10.4 Stage-change entries in the timelines of deals past New, consistent with their stage. Lost deals have entries showing how far they got before being lost, spread across the open stages, so the funnel shows drop-off at each stage.
- R10.5 Dates are set relative to the day the seed runs, so the dashboard always looks current. The data is otherwise fixed (seeded random), so tests can rely on it.
- R10.6 Names are realistic but made up: no real companies or people.

### R11. Quality

- R11.1 Screens open and searches respond without noticeable delay with a few thousand records of each kind.
- R11.2 No errors in the browser console in normal use.
- R11.3 Laptop and desktop widths (1280 px and wider) in light mode. Nothing for phones, no dark mode.
- R11.4 Before it's called done, someone uses every section and action end to end in a real browser and checks each screen by eye.

### Out of scope

Sign-in and users, dark mode, phone layouts, AI, email/calendar/phone integrations, currencies other than USD, reports beyond the dashboard, tags and custom fields, changing pipeline stages, import and export.

## Design

### Architecture

```
browser ── React app (Vite, :5173) ── /api proxy ──> FastAPI (:8000) ── SQLAlchemy Core ──> SQLite file
```

- `npm run dev` runs both with `concurrently`. Vite proxies `/api` to the backend, so the browser only talks to one origin and there's no CORS setup.
- The database file is `backend/data/accountable.db` (git-ignored). The `ACCOUNTABLE_DB_PATH` environment variable overrides it; the tests point it at their own file.
- SQLite runs with `PRAGMA foreign_keys = ON` on every connection, so the delete rules in R4 are enforced by the database.

### Data model

```
organizations  id, name*, website, industry, notes, created_at, updated_at
contacts       id, name*, email, phone, job_title, status* (lead|qualified|customer),
               organization_id → organizations ON DELETE SET NULL, created_at, updated_at
deals          id, name*, stage* (new|qualified|proposal|negotiation|won|lost),
               value* (numeric, USD), probability* (int 0–100), close_date (date),
               expected_close_date_before_close (date, set by R7.4, used and cleared by R7.6),
               position* (int, order within its stage column),
               organization_id* → organizations ON DELETE SET NULL,
               contact_id → contacts ON DELETE SET NULL, created_at, updated_at
activities     id, type* (note|call|email|stage_change), description*, occurred_at* (datetime),
               follow_up_date (date), done* (bool, default false),
               contact_id → contacts ON DELETE CASCADE,
               deal_id → deals ON DELETE CASCADE, created_at, updated_at
               CHECK exactly one of contact_id, deal_id is set
```

- `organization_id` is required when a deal is created or edited, but the column allows null so that R4.2 can keep the deal when its organization is deleted. The deal page then shows "No organization" and the form asks for one at the next save.
- Stage-change entries are activities with type `stage_change`, always on a deal. The API refuses to create, edit or delete them directly.
- Money is stored as a decimal number of dollars (SQLite `NUMERIC`, Python `Decimal`), sent as a JSON number.
- Indexes on every foreign key, on `deals(stage, position)` and on `activities(follow_up_date, done)`.

### Backend

Layout in `backend/`:

```
app/main.py          FastAPI app, routers, startup (create tables, seed if new)
app/db.py            engine, metadata, tables, connection helper
app/schemas.py       Pydantic models for requests and responses
app/routers/         organizations.py, contacts.py, deals.py, activities.py, dashboard.py
app/services/        deal rules (stage change, probability, close date, contact status, positions)
app/seed.py          sample data; `python -m app.seed` is what `npm run seed` runs
tests/               pytest, each test on a fresh temporary database
```

All business rules in R7 live in one place, `services/deals.py`, used by both the form endpoint and the move endpoint, so the board and the form behave the same.

API (all JSON, under `/api`):

| Method and path | Does |
|---|---|
| `GET /organizations` | all, with contact count, open deal count and open value |
| `POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | create, read with contacts and deals, update, delete |
| `GET /organizations/{id}/timeline` | activities of its contacts and its deals, newest first |
| `GET /organizations/{id}/delete-impact` | counts for the delete dialog |
| `GET /contacts?status=` | all, with organization name |
| `POST /contacts`, `GET/PUT/DELETE /contacts/{id}` | create, read with organization and deals, update, delete |
| `GET /contacts/{id}/timeline` | own activities plus main-contact deal activities, newest first |
| `GET /contacts/{id}/delete-impact` | counts for the delete dialog |
| `GET /deals` | all, with organization and contact names, expected revenue, late flag |
| `POST /deals`, `GET/PUT/DELETE /deals/{id}` | create (at the top of its column), read, update (applies R7), delete |
| `POST /deals/{id}/move` | body `{stage, index}`: change stage and/or place, applies R7, renumbers positions in the affected columns in one transaction |
| `GET /deals/{id}/timeline` | its activities, newest first |
| `GET /deals/{id}/delete-impact` | counts for the delete dialog |
| `POST /activities`, `PUT/DELETE /activities/{id}` | create, update, delete (not for stage changes) |
| `PATCH /activities/{id}/done` | body `{done}` |
| `GET /dashboard` | everything in R9 in one response, computed for today |

- Validation errors return 422 with a message per field, which the forms show next to the field.
- An unexpected error returns 500 with a plain message, and its details are printed in the terminal.
- Missing records return 404. Breaking a rule (editing a stage-change entry, an activity with both a contact and a deal) returns 400 with a plain message.
- The backend only answers requests addressed to `localhost` or `127.0.0.1`. There's no sign-in, so this stops another website from pointing its own name at this computer to read or change the data. Anything else gets a 400.
- "Today" comes from one function, so tests can fix the date.
- The dashboard is computed with a handful of SQL aggregate queries, not by loading every row into Python.

### Frontend

Libraries (popular and well supported, as the stack asks):

| Need | Library |
|---|---|
| Routing | React Router |
| Server data, caching, optimistic updates | TanStack Query |
| Tables (search, sort) | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form with Zod |
| Dialogs, selects, menus, tooltips | Radix UI primitives |
| Toast messages | Sonner |
| Icons | Lucide |
| Dates | date-fns |
| Fonts, offline | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |
| Styling | CSS Modules with CSS variables for the brand tokens |

Search, sort and status filter run in the browser on the full list, which is fast at a few thousand rows. Lists are loaded once and refreshed by TanStack Query after each change, so every screen shows the latest data without a reload.

Routes:

```
/                     Dashboard
/organizations        table        /organizations/:id   page
/contacts             table        /contacts/:id        page
/deals                table        /deals/:id           page
/pipeline             board
```

Shared components: `AppShell` (sidebar and page header), `DataTable`, `RecordForm` dialogs for each record, `ConfirmDelete`, `Timeline`, `ActivityForm`, `FollowUpCheck`, `StageBadge`, `StatusBadge`, `Money`, `LateTag`, `StatCard`.

Pipeline moves use an optimistic update: the card and totals change in the cache at once, `POST /deals/{id}/move` follows, and on failure the cache rolls back with a toast. After success, deals, the deal's timeline, its contact and the dashboard are refreshed.

### Layout

- A fixed sidebar on the left, Midnight background with Sea Mist text, the Accountable wordmark at the top and the five sections: Dashboard, Pipeline, Deals, Contacts, Organizations. The current section is marked with a Sea Green pill. This is the one dark surface; everything else is light.
- The page area is `#F0F4F5` with white panels, rounded (12 px), no outlines, a soft shadow at most. No single-edge borders on panels and no rule across the top of the page.
- Each page has a header with its title, a short count or summary, and the main action on the right ("Add deal").
- Record pages: details panel on the left, linked records and timeline on the right.
- Forms open in a dialog over the page, so you don't lose your place.

### Dashboard layout

Mockup B · Focus, chosen 2026-12-31: `docs/mockups/b-focus-dashboard.html`. Where a mockup and a requirement differ, the requirement wins.

1. One large panel. On the left, the summary figures (R9.2): revenue won this month, large, with its change on the month before; under it, open pipeline, expected revenue, win rate and overdue follow-ups, one per line. The overdue count turns Raspberry when there are any. On the right, revenue won per month (line, Sea Green, with a soft fill under the line). Figures in JetBrains Mono; labels in Instrument Sans.
2. The open pipeline, full width: a stacked horizontal bar of open value, a segment per open stage in stage colors, above four tinted stage tiles, each with its deal count, open value, expected revenue and share of open value. A link opens the board.
3. The funnel (centered bars narrowing from New to Won, with value and percentage of New) beside deals won and lost per month (bars, Midnight for won, Raspberry for lost, matching the board's Won and Lost colors).
4. Follow-ups, split into Overdue (Raspberry date tag) and Coming up, each with its count and a tick box per row, beside recent activity (icon per type, one line each, relative time).

Charts have tooltips with exact figures. Axis labels use compact money ("$120K"); tooltips use full money ("$120,500").

### Pipeline board layout

Mockup B · Focus, chosen 2026-12-31: `docs/mockups/b-focus-pipeline.html`.

- A panel above the board shows the open totals (R8.4) beside a bar of open value by stage, in stage colors.
- The four open stages share most of the width and have full cards (R8.2). Won and Lost are narrow columns (about 168 px) of compact cards.

### Brand application

- **Fonts:** Instrument Sans for headings and body; JetBrains Mono for money, percentages, counts and dates in tables; Instrument Serif only for the wordmark tagline ("Sales, in order.") in the sidebar.
- **Ink:** Midnight `#073B4C` on light backgrounds.
- **Stage colors (concern 8):** New Sea Green `#06D6A0`, Qualified Marigold `#FFC145`, Proposal Coral `#F78C6B`, Negotiation Cerulean `#118AB2`, Won Midnight `#073B4C`, Lost Raspberry `#EF476F`. Won and Lost columns on the board have a tinted background and their totals are shown as "Won $X" and "Lost $X", apart from the open totals.
- **Contact status colors:** lead Coral, qualified Marigold, customer Sea Green.
- **Badges:** a light tint of the color as background, with a darkened shade of it as text, because Sea Green and Marigold are too bright for small text on white (Sea Green text `#05866A`, Marigold text `#8A6100`, Coral text `#A84A2E`). Filled buttons use Sea Green with Midnight text (primary) and Midnight outline-free secondary buttons on light grey.
- **Alerts:** Raspberry `#EF476F` with white text for late deals, overdue follow-ups and delete buttons.
- **Information:** Cerulean with white text for links-as-buttons and informational notes.
- Gradients only for the soft fill under the revenue line.

### Wording

Plain, short labels with no exclamation marks: "Add deal", "Log activity", "Mark done", "Delete deal?". Money always shows its currency: `$12,500` in tables and cards, formatted with `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`, no cents unless the value has them. Dates as "15 Dec 2026"; times in timelines as "15 Dec, 14:30". Empty states say what to do next: "No deals yet. Add one to get started."

### Testing

- **Backend (pytest):** each R7 rule; the move endpoint's renumbering within and across columns; each delete rule in R4; timeline merging (R6.3); validation (R2); every dashboard figure against a small fixed data set and a fixed today, including zero months.
- **Frontend (Vitest with Testing Library):** money and date formatting, late and overdue logic, the form's probability autofill, optimistic board totals.
- **End-to-end (Playwright with installed Chrome):** starts backend and frontend on spare ports with a fresh seeded test database, then walks through each success criterion in the intent: dashboard loads with data; add, search, sort, edit and delete in each table with confirm text; status filter; drag a card across and within columns and check it after a refresh; add a deal in a column; win a deal and see the contact become a customer and the dashboard change; log an activity with a follow-up and tick it done on the dashboard; no console errors on any page.
