# Status

The MVP is built and tested, following `docs/plan.md`. (2026-12-31)

## Install

You need [Node.js](https://nodejs.org) 24 or later, [uv](https://docs.astral.sh/uv/getting-started/installation/) and, for the tests only, Google Chrome. uv fetches Python 3.12 itself if you don't have it.

In a terminal, in this folder, run once (this needs the internet):

```
npm install
uv sync
```

## Run

```
npm run dev
```

Then open **http://localhost:5173**. Press Ctrl+C in the terminal to stop.

Your data is kept in `backend/data/accountable.db`. It's created and filled with sample data the first time the app starts, and kept from then on.

**If a port is already in use**, the app says which one and stops. Close the other program, or choose a free port with `ACCOUNTABLE_API_PORT` (usually 8000) or `ACCOUNTABLE_WEB_PORT` (usually 5173):

- Mac or Linux: `ACCOUNTABLE_API_PORT=8001 npm run dev`
- Windows PowerShell: `$env:ACCOUNTABLE_API_PORT=8001; npm run dev`

## Other commands

- `npm run seed` deletes everything in the database and puts the sample data back.
- `npm test` runs every test. It starts the app itself, on other ports and with its own database, so your data is never touched.

## Progress

- **Plan** (2026-12-15): `docs/intent.md` updated with the interview answers: what happens on delete, the pipeline's six columns, what Won and Lost do, the usual stage probabilities, which fields are required, how much sample data, the 12-month dashboard range, and the performance target.
- **Design** (2026-12-17): `docs/spec.md` written: numbered requirements (R1–R11) and the design (data model, API, frontend libraries, layout, brand use, tests). The eight concerns at the top are all decided: funnel from stage history, locked stage-change entries, follow-ups overdue plus 14 days, any contact as a deal's main contact, timelines following the current main contact, `@fontsource` fonts, and Lost in Raspberry.
- **Mockups** (2026-12-31): three directions for the dashboard and pipeline board in `docs/mockups/` (A Classic, B Focus, C Workbench), each as HTML with a PNG screenshot beside it. **Decided: B Focus, for both the dashboard and the pipeline board.** `docs/spec.md` is updated to match.
- **Build plan** (2026-12-31): `docs/plan.md` written: files that change, eight phases of work traced to the spec's requirements, risks, and the tests that prove it.
- **Phase 1, skeleton** (2026-12-31): one command starts the backend and frontend, one command runs the three test suites.
- **Phase 2, data and rules** (2026-12-31): the four tables, the delete rules, validation, and every deal rule (stages, close dates, winning, places on the board) in `backend/app/services/deals.py`. The four proposed answers in the plan's Risks section are built as proposed.
- **Phase 3, API and sample data** (2026-12-31): every endpoint in the spec, timelines, the dashboard's figures, and the sample data, added on first start and by `npm run seed`.
- **Phase 4, app shell and records** (2026-12-31): the sidebar and five sections, and organizations, contacts and deals with searchable, sortable tables, forms, delete dialogs that say what else is affected, and a page for each record.
- **Phase 5, activities and timelines** (2026-12-31): notes, calls and emails on contacts and deals, with follow-ups that can be ticked and unticked. A deal's entries also show on its main contact's page. Stage changes are logged by themselves.
- **Phase 6, pipeline board** (2026-12-31): mockup B's board. Cards move by mouse or keyboard (Space, arrow keys, Space), totals change on dropping, and a card goes back with a message if saving fails.
- **Phase 7, dashboard** (2026-12-31): mockup B's dashboard, plus its "Log activity" button, which asks which deal or contact the activity is for.
- **Phase 8, finish** (2026-12-31): checked with 3,000 of each record. Tables and board columns now draw 40 items at first and more on scrolling, which took the board from about 3 seconds to open to about 0.2. Also checked with no internet connection, and from a clean copy of this folder. Not yet tried on Mac or Windows.
- **Mockup check** (2026-12-31): the dashboard and pipeline measured against mockup B at 1440 px, and the icons, spacing, funnel, charts, follow-up labels and column totals corrected to match. Kept on purpose: "Add deal" and expected revenue on Won and Lost (the spec asks for them), Lucide icons, and slightly narrower Won and Lost columns below 1400 px, where the mockup's own cards overflow.
- **Organization timeline** (2026-12-31): an organization's page now ends with a timeline of the activities on its contacts and deals, each linking to where it was logged. Follow-ups can be ticked there; logging, editing and deleting stay on the contact's or deal's page. Added to `docs/intent.md` and `docs/spec.md` (R5.1, R6.3a).
- **Review fixes** (2026-12-31): the branch was reviewed against `docs/REVIEW.md`, and all seven findings are fixed, each with a test except the last. (1) Pressing Back after deleting a record says it no longer exists, instead of showing the old copy. (2) The backend only answers requests addressed to `localhost` or `127.0.0.1`, so other websites can't reach the data. (3) A form that can't load its choices says so and offers "Try again". (4) A new deal switched from Won or Lost to an open stage doesn't keep today as its expected close date. (5) A deal that had no close date has none again when it's reopened (R7.6 updated). (6) Starting also stops with a message when another program has the port on the computer's IPv6 address. (7) `docs/plan.md` now covers the organization timeline.
- **Second review fixes** (2026-12-31): the branch was reviewed again, and all five findings are fixed. (1) A follow-up that was ticked done is to do again when it's given a new date, so it's back on the dashboard. (2) Dates need the year in full: a year typed as "27" is refused instead of being saved as the year 27. (3) An unexpected error in the backend says so, instead of saying that Accountable isn't responding. (4) A program on the IPv6 address of the backend's port no longer stops Accountable from starting; the web port is still checked on both addresses. (5) The three rules in `docs/plan.md` that were waiting to be confirmed are now in `docs/spec.md` (R7.2a and R7.3).
