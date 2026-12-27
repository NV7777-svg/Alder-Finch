# Release checks

- The 1080p walkthrough uses live Power BI Desktop recordings with edited pauses, click highlights, on-screen text and a narrated audio track. The MP4 passed a full decode check.

- Recomputed £8,587,247.02 net sales, 17,582 positive invoices and £523.50 gross average order value in DuckDB. All ten monthly changes reconcile within a penny.
- Refreshed five embedded tables in Desktop. Refresh reconstructs the historical snapshot.
- Reviewed 13 rendered pages. Checked the PBIX archive, opening page, canvas bounds and 113 page destinations programmatically. Reading view exposes eight core tabs. Segments, Retention and Markets remain accessible through the report menu. Product and Market detail are drill-through destinations. All five supporting tabs are hidden in reading view. Desktop edit mode can still display them.
- Tested Party filtering, the bunting preview, clearing the filter, cake stand and UK right-click drill-throughs, monthly filtering, margins and basket scenarios. Individual Ctrl+click actions were not exhaustively tested.
- Checked 3,721 distinct products and 27 planning combinations. Shortened chart transitions and added reduced-motion CSS. Behavior depends on the HTML visual host.
- External images require internet access and may disappear. Individual photos and every product combination have not been manually verified. No cross-device test was performed.

## Gallery production

The 13 gallery images are 2,720 × 1,600 PNG renders of the report’s HTML and SVG measures, evaluated in Power BI Desktop. Native navigation, slicers and charts are recreated for the static previews. Spacing, typography and filter lists can differ from Desktop. Linked artwork varies in resolution. See the [original Desktop captures](https://github.com/NV7777-svg/Alder-Finch/tree/77e15c19e4b491a81dcb7409674f55233fdb8868/screenshots) for the exact interface.

The Actions page still combines the capacity test with a lighting and gift-bundle offer. Re-export `screenshots/11-actions.png` from Power BI Desktop on Windows after giving the capacity test its own dispatch-time and orders-shipped-on-time rule. The website uses cropped copies in `assets/web/` and does not redraw the Power BI visual.


## Reproducible ledger and next Actions-page revision

A standalone [reproduction runner](sql/README.md) and deterministic fixture tests are now available; see the [capacity-pilot specification](docs/actions-capacity-pilot.md) for the proposed separate fulfilment and merchandise actions. The existing PBIX and screenshot still show the combined action; native Power BI testing and fulfilment source data remain pending.

Verified 2026-12-27 in Python 3.12 / DuckDB 1.4.3: three deterministic regression tests passed, including repeated rows and quoted descriptions; live UCI ZIP download reproduced 541,909 source rows, 471,713 eligible January–November 2011 rows, £8,587,247.02 net, 17,582 positive invoices and £523.50 gross AOV. Monthly net and growth bridge checks passed. Workbook SHA-256: `43465a06f2ccf7c8b5bd2892bc7defb52f97487934fe93b16ae4c3936424676d`. These are SQL reproduction checks, not native Power BI refresh tests.
