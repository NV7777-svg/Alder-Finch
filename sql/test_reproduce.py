import tempfile
import unittest
from datetime import datetime
from pathlib import Path

from openpyxl import Workbook

from reproduce import HEADERS, prepare, reproduce


class ReproductionTests(unittest.TestCase):
    def make_workbook(self, root):
        workbook = Workbook()
        sheet = workbook.active
        sheet.append(HEADERS)
        rows = [
            ("H0", "12345", "Candle", 1, datetime(2010, 12, 10), 5, 1, "UK"),
            ("A1", "12345", 'Candle 7"', 2, datetime(2011, 1, 2), 5, 1, "UK"),
            ("A1", "12345", 'Candle 7"', 2, datetime(2011, 1, 2), 5, 1, "UK"),
            ("C1", "12345", "Candle", -1, datetime(2011, 1, 3), 5, 1, "UK"),
            ("A2", "11111", "Mug", 1, datetime(2011, 2, 6), 12, None, "France"),
            ("A3", "11111", "Mug", 1, datetime(2011, 2, 6), 0, 2, "UK"),
            ("A4", "11111", "Mug", 1, datetime(2011, 12, 1), 12, 2, "UK"),
        ]
        for row in rows:
            sheet.append(row)
        path = root / "fixture.xlsx"
        workbook.save(path)
        return path

    def test_determinism_and_reconciliation(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = self.make_workbook(root)
            results = []
            for name in ("one", "two"):
                stage = root / name
                stage.mkdir()
                results.append(reproduce(path, stage))
            first, second = results
            self.assertEqual(first, second)
            self.assertEqual(first["source_rows"], 7)
            self.assertEqual(first["eligible_2011_jan_nov_rows"], 4)
            self.assertEqual(first["net_sales_gbp"], "27.00")
            self.assertEqual(first["positive_invoices"], 2)
            self.assertEqual(first["gross_aov_gbp"], 16.00)
            self.assertEqual(first["checks"]["monthly_growth_bridge"], "pass")

    def test_reference_check_rejects_fixture(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = self.make_workbook(root)
            with self.assertRaisesRegex(AssertionError, "Published reference mismatch"):
                reproduce(path, root, verify_reference=True)

    def test_unexpected_schema_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = root / "bad.xlsx"
            book = Workbook()
            book.active.append(["wrong"])
            book.save(path)
            with self.assertRaisesRegex(ValueError, "headers"):
                prepare(path, root / "raw.csv")


if __name__ == "__main__":
    unittest.main()
