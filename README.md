# 311 flooding dashboard

Seasonal rates of finished Toronto 311 flooding requests, one panel per ward. The charts are in `311 service request/Dashboard/`. Each bar is requests per 1,000 eligible homes.

The live map uses the same filters, request groups, season order and rate per 1,000 homes: [stopthefloods.com](https://zizhenggao.github.io/urban-basement-flood/).

[![stopthefloods.com map of finished 311 flooding requests by ward](docs/site-preview.png)](https://zizhenggao.github.io/urban-basement-flood/)

The notebook `311_SR_dashboard.ipynb` runs both charts for 2019 through November 2026. The script behind them is `plot_flood_requests_by_season.py`.

## What is counted

Each yearly file (`SR2019.csv` through `SR2026.csv`) is a 311 extract. A request is kept when its service type is listed in `311_SR_label_to_keep.csv` and it is finished: status **Closed** before 2022, and **Completed** from 2022 on.

Those six service types are drawn as two series:

| Chart label | 311 service types |
|---|---|
| On street overflow (city's responsibility) | Catch Basin - Blocked / Flooding; Catch basin (Storm) - Overflowing; Maintenance Hole - Overflowing; Road Water Ponding; Sewer main-Backup |
| Home block (property's responsibility) | Sewer Service Line-Blocked |

## Seasons

Bars run left to right as spring, summer, fall, winter.

| Season | Months |
|---|---|
| Spring | March–May |
| Summer | June–August |
| Fall | September–November |
| Winter | December–February |

December belongs to the next year's winter. Winter 2020 is December 2019 through February 2020.

## Why the numbers are per 1,000 homes

A ward with more houses will file more 311 calls even when each house is equally likely to flood. The raw count mostly shows how big the ward is. The rate shows how common the problem is.

Eligible homes are the low-rise houses that can flood and can get a city flood-protection device: single-family homes, duplexes, and triplexes. Those counts come from the June 2025 Basement Flooding Protection Program summary (`policy context/Basement Flooding Protection Program Summary .pdf`). A home with a device and a home without one are added together. Ward 13 has about 3,400 of these homes. Ward 25 has about 21,900.

Dividing by that number and multiplying by 1,000 answers: for every 1,000 of these homes, how many flooding requests were finished? A smaller ward can then rank above a larger one when flooding is more common there. The same June 2025 home count is used for every season from 2019 through 2026.

## Charts

- **By ward and season** pools every year into four bars. One small panel per ward.
- **By ward, season, and year** (`--by-year`) gives each ward its own row, with a bar for each season of each year.

## Data sources

- **311 requests.** [311 Service Requests – Customer Initiated](https://open.toronto.ca/dataset/311-service-requests-customer-initiated/). The chart files are `SR2019.csv` through `SR2026.csv`. The live map uses the same finished requests, through 31 October 2026.
- **Ward boundaries.** [City Wards](https://open.toronto.ca/dataset/city-wards/), the current 25-ward model. The map drawing is a simplified outline. Address search uses the longitude-and-latitude boundaries in `web/public/city-wards-4326.geojson` and `ward-address-search/data/city-wards-4326.geojson`.
- **Ward profiles.** [Ward Profiles, 25 Ward Model](https://open.toronto.ca/dataset/ward-profiles-25-ward-model/). The 2021 census counts in `ward-address-search` come from `2023-wardprofiles-2011-2021-censusdata.xlsx`. Those are census homes, not the flood-request counts.
- **Address lookup.** A typed address is located with the [Esri World Geocoding Service](https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer), then matched to the ward boundary that contains that point.
- **Licence.** The City of Toronto files are used under the [Open Government Licence – Toronto](https://www.toronto.ca/city-government/data-research-maps/open-data/open-data-licence/).

## Run

From `311 service request/Dashboard/`:

```bash
python3 -m pip install -r ../../requirements.txt
python3 plot_flood_requests_by_season.py SR2019.csv SR2020.csv SR2021.csv SR2022.csv SR2023.csv SR2024.csv SR2025.csv SR2026.csv -o flood_requests_by_season.png
python3 plot_flood_requests_by_season.py SR2019.csv SR2020.csv SR2021.csv SR2022.csv SR2023.csv SR2024.csv SR2025.csv SR2026.csv --by-year -o flood_requests_by_ward_season_year.png
```

With no CSV arguments, the script uses `SR2019.csv` and `SR2020.csv` beside itself. Open `311_SR_dashboard.ipynb` in this folder to draw both charts and show the images.

## Run the web page

The page is in `web/` and needs Node 18 or newer.

```bash
cd web
npm install
npm run dev
```

Open http://localhost:5173. `npm run dev` and `npm run build` first run `web/scripts/build-wards.mjs`, which writes `web/public/wards.json` from `future development material/outputs/ward_index.csv`. That file is generated and not kept in git, so the page does not build if the CSV is moved.

The map colours and the charts come from `web/public/flood_requests.json`, which is kept in git. It holds exact counts per ward, year, season and request type, and the eligible homes of each ward. The page divides one by the other to get requests per 1,000 homes, and it reads seasons and request types by name. Run the script again when new 311 files arrive:

```bash
python3 "311 service request/Dashboard/build_flood_requests_json.py"
```

It needs `pandas` and `matplotlib` (see `requirements.txt`). It reuses `load_requests` and `load_eligible_homes` from `plot_flood_requests_by_season.py`, so the page and the notebook use the same filters, groups, season order, December rule and homes. It stops if the counts do not add up.

To see the published version on your computer (GitHub Pages), build it and serve it under the same path. `npm run preview` alone serves from `/` and shows a blank page:

```bash
cd web
GITHUB_PAGES=true npm run build
npx vite preview --base /urban-basement-flood/
```

Open http://localhost:4173/urban-basement-flood/. The workflow in `.github/workflows/pages.yml` builds and publishes the page on every push to `main`.

Run the tests with `python3 -m pytest -q tests`.

`city-wards-4326.geojson` is in `web/public/` (the address search on the page) and in `ward-address-search/data/` (the standalone tool). The two copies are on purpose; update both if the City publishes new boundaries.
