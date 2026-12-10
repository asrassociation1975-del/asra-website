# Regulatory section data

`assets/data/regulatory.json` drives /regulatory/ and the ASRA ALERT ticker.

* `items`: rules and proposals. `k` is `adopted` (new rule: law, final rule, court
  decision, bulletin, adopted NAIC model) or `proposed` (bill, proposed or draft rule,
  NAIC draft). `d` is the date of the action (YYYY-MM-DD, YYYY-MM or YYYY). Items dated
  within 30 days show in the ticker. Every item needs at least one source link.
  Topics: assoc, mkt, stm, supp, travel.
* `naic`: built by `mkstates.py` from the NAIC model law state pages
  (content.naic.org/sites/default/files/model-law-state-page-<n>.pdf), converted with
  `pdftotext -layout` and split into columns by `statepage.py`. Column placement was
  checked against rendered pages. Do not use a summarizer for these pages; it misplaces columns.
* `stldi`: KFF state classification (available, unavailable, prohibited).
* `assets/data/eligibility.json`: group and blanket eligibility and A&H surplus lines,
  from the A&H Eligible Groups Finder (statutes read September 2026).
