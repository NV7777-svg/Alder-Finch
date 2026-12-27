# Actions page — fulfilment capacity pilot (implementation specification)

**Status:** Ready for native Power BI implementation; not a claim of a deployed dashboard change. The distributed PBIX and existing Actions-page capture remain unchanged. The UCI Online Retail dataset does not include dispatch, promised-delivery, staffing or fulfilment events. The capacity pilot below is a proposed operational measurement design, not observed retailer outcomes.

## Split the existing actions

| Action | Owner | Decision | Measures |
| --- | --- | --- | --- |
| Fulfilment capacity pilot | Fulfilment operations | Evaluate flexible shifts at peak volume before permanent capacity | Dispatch time, orders dispatched on time, sample size |
| Lighting and gift bundle test | Trading / merchandising | Test incremental bundle economics independently | Incremental contribution, credits, conversion; a controlled comparison |
| Repeat buyer offer | Customer marketing | Measure second-order lift against a holdout | Incremental repeat orders and profit after offer costs |

**Pilot design:** compare similar weekday/hour demand windows in baseline vs pilot cohorts. Capture fulfilment and cancellation status, cohort assignment, staffing-hours, and dispatch promise agreed before the trial. Do not use invoice timestamps as shipment timestamps or assume an invoice was shipped.

## Required new fact

Create `Fulfilment` at one row per unique order, with `OrderID` (unique and nonblank), `OrderPlacedAt` (datetime), `DispatchDueAt` (datetime), `DispatchedAt` (nullable datetime), `Eligible` (Boolean, excludes cancellations and invalid timelines), and `PilotGroup` (Baseline/Pilot). All timestamps must share the same business time zone. Add a date-only `OrderDate` and relate it to the existing calendar where appropriate. Restrict the pilot comparison to mature cohorts: dispatch due date at or before an explicit reporting cutoff. Filter to eligible orders with valid dates, not to completed orders only. Create a disconnected `Reporting Cutoff[AsOf]` selection maintained by the reporting owner.

```DAX
Eligible Mature Orders =
VAR Cutoff = SELECTEDVALUE('Reporting Cutoff'[AsOf])
RETURN
IF(NOT ISBLANK(Cutoff),
    CALCULATE(
        DISTINCTCOUNT(Fulfilment[OrderID]),
        KEEPFILTERS(FILTER(Fulfilment,
            Fulfilment[Eligible] &&
            NOT ISBLANK(Fulfilment[DispatchDueAt]) &&
            Fulfilment[DispatchDueAt] <= Cutoff
        ))
    )
)

Orders Dispatched On Time =
VAR Cutoff = SELECTEDVALUE('Reporting Cutoff'[AsOf])
RETURN
IF(NOT ISBLANK(Cutoff),
    CALCULATE(
        DISTINCTCOUNT(Fulfilment[OrderID]),
        KEEPFILTERS(FILTER(Fulfilment,
            Fulfilment[Eligible] &&
            NOT ISBLANK(Fulfilment[DispatchDueAt]) &&
            Fulfilment[DispatchDueAt] <= Cutoff &&
            NOT ISBLANK(Fulfilment[DispatchedAt]) &&
            Fulfilment[DispatchedAt] <= Fulfilment[DispatchDueAt] &&
            Fulfilment[DispatchedAt] <= Cutoff
        ))
    )
)

On-Time Dispatch % =
DIVIDE(COALESCE([Orders Dispatched On Time], 0), [Eligible Mature Orders])

Median Dispatch Hours =
VAR Cutoff = SELECTEDVALUE('Reporting Cutoff'[AsOf])
RETURN
IF(NOT ISBLANK(Cutoff),
    MEDIANX(
        FILTER(Fulfilment,
            Fulfilment[Eligible] &&
            NOT ISBLANK(Fulfilment[OrderPlacedAt]) &&
            NOT ISBLANK(Fulfilment[DispatchDueAt]) &&
            Fulfilment[DispatchDueAt] <= Cutoff &&
            NOT ISBLANK(Fulfilment[DispatchedAt]) &&
            Fulfilment[DispatchedAt] <= Cutoff
        ),
        (Fulfilment[DispatchedAt] - Fulfilment[OrderPlacedAt]) * 24
    )
)
```

On-time rate includes mature unshipped orders as misses. Median dispatch hours includes only completed orders as of the cutoff and must be interpreted beside coverage/completeness; display numerator and eligible denominator. No denominator and missing cutoff should display “No eligible data”, not an invented 0% KPI. An optional time target (for planning, e.g. median ≤24 hours and ≥95% on-time dispatch) is illustrative until operations approves targets and baseline data.

## Layout & acceptance

1. Replace the combined action on Actions with **two separate rows/cards**: Capacity and Merchandise test. Keep the repeat-buyer row.
2. Capacity card: display Baseline/Pilot, eligible sample size, median dispatch hours and on-time dispatch percentage. If no fulfilment table is loaded, explicitly display “Fulfilment data required”.
3. Keep commercial test metrics separate; do not mix order speed with product growth.
4. Test with a fixture of one on-time order, one late-dispatched order, one mature unshipped order, one future due date and one cancelled order. Expected denominator 3, numerator 1, rate 33.33%; median over two completed rows only. Confirm cutoff blank yields blank and cohort slicers work.
5. Confirm no double count for orders containing multiple lines, then re-export `screenshots/11-actions.png` from genuine Power BI Desktop and update website renders only after native QA.

These DAX measures are an implementation draft; they have not been evaluated in Power BI Desktop.
