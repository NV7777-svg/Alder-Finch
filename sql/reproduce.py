#!/usr/bin/env python3
"""Download UCI Online Retail and reproduce the existing DuckDB ledger (not the PBIX)."""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
import urllib.request
import zipfile
from datetime import datetime
from decimal import Decimal

import duckdb
from openpyxl import load_workbook

SOURCE = "https://archive.ics.uci.edu/static/public/352/online+retail.zip"
ATTRIBUTION = "Chen, D. (2015). Online Retail [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5BW33. CC BY 4.0."
HEADERS = ["InvoiceNo", "StockCode", "Description", "Quantity", "InvoiceDate", "UnitPrice", "CustomerID", "Country"]
TABLES = ("monthly", "products", "families", "exposure", "groupsummary", "retention")
SQL = Path(__file__).with_name("ledger.sql").read_text(encoding="utf-8")


def digest(path):
    with Path(path).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def download(directory):
    archive = directory / "online-retail.zip"
    with urllib.request.urlopen(SOURCE, timeout=120) as response, archive.open("wb") as destination:
        shutil.copyfileobj(response, destination)
    with zipfile.ZipFile(archive) as z:
        matches = [i for i in z.infolist() if Path(i.filename).name == "Online Retail.xlsx"]
        if len(matches) != 1:
            raise ValueError("Expected exactly one Online Retail.xlsx in the UCI archive")
        workbook = directory / "Online Retail.xlsx"
        # Copy to a fixed destination; never extract archive-supplied paths.
        with z.open(matches[0]) as source, workbook.open("wb") as destination:
            shutil.copyfileobj(source, destination)
    return workbook


def prepare(workbook, destination):
    """Retain all source lines, blanks and timestamps. Reject unexpected schema."""
    wb = load_workbook(workbook, read_only=True, data_only=True)
    try:
        if len(wb.worksheets) != 1:
            raise ValueError("Expected one worksheet")
        rows = wb.active.iter_rows(values_only=True)
        if list(next(rows)) != HEADERS:
            raise ValueError("Unexpected Online Retail headers")
        count = 0
        with destination.open("w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(HEADERS)
            for row in rows:
                if all(v is None for v in row):
                    continue
                values = list(row)
                if not isinstance(values[4], datetime):
                    raise ValueError(f"Invalid date in input row {count + 2}")
                values[4] = values[4].isoformat(sep=" ", timespec="seconds")
                writer.writerow(values)
                count += 1
        return count
    finally:
        wb.close()


def reproduce(workbook, stage, verify_reference=False):
    raw_count = prepare(workbook, stage / "raw.csv")
    previous = Path.cwd()
    try:
        os.chdir(stage)
        with duckdb.connect(":memory:") as db:
            db.execute(SQL)
            for name in TABLES:
                db.execute(f"COPY (SELECT * FROM {name} ORDER BY ALL) TO '{name}.csv' (HEADER)")
            rows, net, positive_invoices, aov = db.execute(
                """SELECT count(*),sum(amount),count(distinct inv) filter(amount>0),
                          sum(gross)/count(distinct inv) filter(amount>0) FROM tx"""
            ).fetchone()
            if net is None:
                raise ValueError("No eligible transactions")
            monthly_net = db.execute("SELECT sum(net) FROM monthly").fetchone()[0]
            if net != monthly_net:
                raise AssertionError("Monthly totals do not reconcile to eligible net sales")
            errors = db.execute(
                """SELECT count(*) FROM monthly WHERE change_net IS NOT NULL
                    AND abs(change_net-volume_effect-basket_effect-credit_effect) > 0.01"""
            ).fetchone()[0]
            if errors:
                raise AssertionError("Monthly growth components do not reconcile")
            manifest = {
                "source": ATTRIBUTION,
                "source_url": SOURCE,
                "workbook_sha256": digest(workbook),
                "ledger_sql_sha256": hashlib.sha256(SQL.encode("utf-8")).hexdigest(),
                "source_rows": raw_count,
                "eligible_2011_jan_nov_rows": rows,
                "net_sales_gbp": str(net.quantize(Decimal("0.01"))),
                "positive_invoices": positive_invoices,
                "gross_aov_gbp": round(float(aov), 2),
                "checks": {"monthly_net": "pass", "monthly_growth_bridge": "pass"},
                "duckdb_version": duckdb.__version__,
                "output_sha256": {p.name: digest(p) for p in sorted(stage.glob("*.csv"))},
            }
            if verify_reference:
                expected = (541909, "8587247.02", 17582, 523.50)
                actual = (raw_count, manifest["net_sales_gbp"], positive_invoices, manifest["gross_aov_gbp"])
                if actual != expected:
                    raise AssertionError(f"Published reference mismatch: {actual} != {expected}")
                manifest["checks"]["published_reference"] = "pass"
            (stage / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
            return manifest
    finally:
        os.chdir(previous)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workbook", type=Path, help="Local copy of the original XLSX; bypass download")
    parser.add_argument("--output", type=Path, default=Path("build/repro"))
    parser.add_argument("--verify-reference", action="store_true", help="Check full public data against published QA totals")
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists():
        raise SystemExit(f"Output already exists: {output}. Choose a new directory.")
    local = args.workbook.resolve() if args.workbook else None
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="alder-", dir=output.parent) as tmp:
        root = Path(tmp)
        source = local or download(root)
        stage = root / "output"
        stage.mkdir()
        manifest = reproduce(source, stage, args.verify_reference or local is None)
        stage.rename(output)  # Publish only a complete, validated run.
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
