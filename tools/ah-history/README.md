# A&H Industry Data history

`assets/data/ah-industry-history.json` holds the year by year figures behind the
"Trend over time" chart on /resources/ah-industry-data/.

* Built once from the NAIC Accident and Health Policy Experience Report editions
  for data years 2009 to 2024 (text extracted with `pdftotext -layout`), plus the
  2025 figures already in `ah-industry-data.json`. Scripts: `parse.py` (market share
  by line of business tables), `agg.py` (aggregated totals for all statement types),
  `trend.py` (five year summary), `build.py` and `mkhist.py`.
* Each new edition is added with `append_year.py` after `ah-industry-data.json`
  has been refreshed.

Rules the data follows:
* Companies are matched across years by NAIC group or company code.
* Product line and company figures for a year come from that year's edition.
  Market totals use the newest edition that reports the year.
* All markets = Individual + Group + Other, the same way every year (the NAIC's
  own grand total includes non U.S. policy forms in some editions and not others).
* Loss ratio = (incurred claims + change in contract reserves) / earned premium.
* 2021 product line and company figures are left out (large one year drops in the
  2021 edition after the NAIC revised the exhibit). 2016 is missing because that
  edition was not loaded.
* Nothing is estimated or filled in.
