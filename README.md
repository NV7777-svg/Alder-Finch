# Alder & Finch · The winter buying meeting

**Power BI · DuckDB SQL · DAX · HTML and SVG**

November sales grew **36.5%** while shoppers spent **£21 less per order**. Should a homeware retailer buy more stock, add fulfilment capacity or protect repeat buyers?

[Live preview](https://nv7777-svg.github.io/Alder-Finch/) · [Download the PBIX](https://raw.githubusercontent.com/NV7777-svg/Alder-Finch/1cbf987852146df07a7888d9d728c4f795fdbfd3/downloads/Alder-Finch.pbix) · [Read the case study](CASE-STUDY.md) · [Browse 13 high-resolution renders](screenshots/)

The live preview is a static page at the repository root. It becomes available at that URL after GitHub Pages is enabled for `main` / root. The stylesheet is loaded as `styles.css?v=20261226-2`; change that query string on every Pages deploy so browsers fetch the new CSS.

## Narrated walkthrough (82 seconds)

![Alder & Finch — The winter buying meeting](video/alder-finch-cover.png)

<details>
<summary><strong>Watch here on GitHub</strong></summary>

https://github.com/user-attachments/assets/1d143f4c-86f0-4f9f-9017-db8c83543e50

</details>

[Open MP4](video/alder-finch.mp4) · [Timed captions](video/alder-finch.vtt) · [Walkthrough guide](video/)

<details><summary>View the dashboard screenshot</summary>

[![Monthly performance and November growth drivers](screenshots/02-overview.png)](screenshots/02-overview.png?raw=true)

</details>

## Reproduce the underlying analysis

Run the [Python + DuckDB reproduction runner](sql/README.md) to download the original UCI dataset, rebuild the analytical ledger and validate the published totals. See the [fulfilment capacity pilot implementation specification](docs/actions-capacity-pilot.md) for the proposed split of capacity and merchandise actions; native PBIX changes are pending.

## Three buying decisions

| Question | Evidence | Proposed action |
| --- | --- | --- |
| Can we handle another peak? | November brought 729 additional orders. | Test flexible shifts before adding permanent capacity. |
| Which products deserve a reorder? | The leading cake stand generated £131,962 net with £8,646 in credits. | Inspect credit reasons and packaging before increasing stock. |
| How exposed are we to repeat buyers? | Multi-order customers generated 92.8% of identified net sales. | Assign account owners and test a second-order offer against a holdout. |

## Run the buying meeting

Start on **Overview**. Use **Growth** to explain November, **Range** and **Products** to challenge the reorder, and **Accounts** to assess exposure. Finish with **Plan** and **Actions**.

<details>
<summary>Controls and supporting analysis</summary>


Open the [Public PBIX](downloads/) in Power BI Desktop on Windows. Ctrl+click the emerald menu in edit mode. The embedded snapshot works without local data files.

1. Choose **Growth** and select a month to separate volume, basket and credit effects.
2. In **Range**, lower the assumed kitchen margin to 25% and watch the decision change.
3. In **Products**, filter by category and click a card. Right-click a ranked row and choose **Drill through → Product detail** for the full profile.
4. In **Markets**, right-click a market bar and drill through. Select a month to recalculate weekday credit rates.
5. In **Plan**, change basket size and check the orders needed to reach the target.

Use the menu for **RFM** (who to contact), **Cohorts** (when buyers return) and **Markets** (where credits arise). Those tabs are hidden in reading view.

</details>

[![Catalogue with product search, category filters and reference photos](screenshots/05-products.png)](screenshots/05-products.png?raw=true)

[SQL analysis](sql/) · [DAX measures](dax/) · [QA notes](QA.md) · [Download and checksum](downloads/README.md)

Alder & Finch is fictional. The analysis uses Daqing Chen’s [Online Retail](https://doi.org/10.24432/C5BW33) dataset from UCI under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Transactions were cleaned and aggregated for January–November 2011. [Third-party photography](screenshots/README.md) is illustrative and outside the dataset licence.

*Previews are high-resolution report renders with recreated native controls. [View the original Desktop captures](https://github.com/NV7777-svg/Alder-Finch/tree/77e15c19e4b491a81dcb7409674f55233fdb8868/screenshots).*
