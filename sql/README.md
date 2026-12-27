# Reproduce the analysis

The public [UCI Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail) dataset is licensed under CC BY 4.0: Chen, D. (2015), [Online Retail](https://doi.org/10.24432/C5BW33), UCI Machine Learning Repository. The Python runner downloads the official ZIP, extracts only the expected workbook, normalizes timestamps without altering source-line multiplicities, and executes `ledger.sql` in DuckDB. No raw data is committed.

From the repository root with Python 3.12:

```sh
python -m venv .venv
# Activate .venv for your platform (Windows PowerShell: .venv\Scripts\Activate.ps1)
python -m pip install -r sql/requirements.txt
python sql/reproduce.py
python -m unittest discover -s sql -p "test_*.py"
```

The default run writes `build/repro/` only after validation. Choose a fresh directory for each run using `--output build/repro-2`. If the network is unavailable, use the unmodified original UCI workbook:

```sh
python sql/reproduce.py --workbook "/path/to/Online Retail.xlsx" --verify-reference --output build/repro-local
```

Outputs: `raw.csv`, `Ledger.csv` (market/month/day aggregate), plus `monthly.csv`, `products.csv`, `families.csv`, `exposure.csv`, `groupsummary.csv`, and `retention.csv`. The manifest identifies the source and code hashes, raw/eligible row counts, key metrics, output hashes and reconciliation checks. Full-download runs verify 541,909 source rows, £8,587,247.02 net sales, 17,582 positive invoices and £523.50 gross AOV against the published QA reference. A local fixture can be processed without the full-dataset check.

Repeated lines are retained because the data has no unique line ID. Nonpositive prices and zero quantities are excluded. Negative amounts become credits. Merchandise ranks use five-digit stock codes with optional letters, so totals differ from the full ledger. December 2010 provides context for first purchase; reported transactions cover January–November 2011. No dispatch, delivery or promised-date fields exist. The PBIX includes additional presentation markup and planning inputs; this pipeline reproduces the documented SQL ledger and analytical tables, not the entire PBIX refresh or its artwork.
