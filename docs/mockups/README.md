# Mockups

**Decided (2026-12-31): B · Focus, for both the dashboard and the pipeline board.** A and C are kept for reference only.

Three directions for the dashboard and the pipeline board. Each follows `docs/spec.md` (layout, brand application, concerns 2, 4 and 8) and the brand skill. Open any HTML file in a browser; the PNG beside it is a 1440 px wide screenshot.

| | Dashboard | Pipeline |
|---|---|---|
| **A · Classic**: the spec's layout as written: a row of five stat cards, then charts, pipeline and funnel, follow-ups and activity in pairs. Six equal board columns with full cards. | `a-classic-dashboard.html` | `a-classic-pipeline.html` |
| **B · Focus**: one large revenue panel with the key figures beside the line chart; the open pipeline as a full-width band of stage tiles; follow-ups split into Overdue and Coming up. The board gives open stages the room and shows Won and Lost as narrow lists. | `b-focus-dashboard.html` | `b-focus-pipeline.html` |
| **C · Workbench**: work first. Follow-ups and activity hold a left column; a compact stat strip, revenue line with won/lost bars on one month axis, pipeline bars showing open value against expected revenue, and a stepped funnel. Dense board cards with a probability meter and expected revenue. | `c-workbench-dashboard.html` | `c-workbench-pipeline.html` |

`shared.css` and `shared.js` hold the brand tokens, sample data (illustrative, "today" is 17 Dec 2026), formatting and chart helpers.

Mockups load fonts from Google Fonts for convenience; the app itself bundles them with `@fontsource` (concern 7).
