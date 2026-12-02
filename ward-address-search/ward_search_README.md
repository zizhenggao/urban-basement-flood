# Ward address search

Look up a Toronto address and see which of the 25 wards it falls in, plus a short 2021 census profile for that ward.

## Open it

From this folder:

```bash
python3 serve.py
```

Then open http://127.0.0.1:8765/

## Files

- `data/2023-wardprofiles-2011-2021-censusdata.xlsx` — City of Toronto ward profiles, 25-ward model, from [open.toronto.ca](https://open.toronto.ca/dataset/ward-profiles-25-ward-model/).
- `data/ward-profiles-2021.json` — population, age, and dwelling counts pulled from the workbook's `2021 One Variable` sheet.
- `data/city-wards-4326.geojson` — official city ward boundaries in longitude and latitude. The search uses these shapes, not the map drawing on the dashboard.
- `address-search.html` — the search box.
- `serve.py` — serves the page and looks up the address.

The census dwelling counts are not the eligible-home counts used for flood-request rates.
