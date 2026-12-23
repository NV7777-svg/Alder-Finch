# Reproduce the analysis

Download [UCI Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail) by Daqing Chen, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Export the worksheet as UTF-8 raw.csv with original headers, ISO timestamps and decimal points. Run ledger.sql from that directory in DuckDB. It writes Ledger.csv and leaves temporary tables in the session. Query monthly, products, families, exposure, groupsummary and retention before closing it.

Repeated lines are preserved because no unique line ID exists. Nonpositive prices and zero quantities are excluded. Negative amounts become credits. Merchandise ranks use five-digit stock codes with optional letters, so totals differ from the full ledger. The PBIX includes additional presentation markup and planning inputs.
