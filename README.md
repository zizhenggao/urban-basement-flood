# 311 flooding dashboard

Seasonal counts of finished Toronto 311 flooding requests, one panel per ward. The charts are in `311 service request/Dashboard/`.

The same requests are on the live map: [stopthefloods.com](https://zizhenggao.github.io/urban-basement-flood/).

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

## Charts

- **By ward and season** pools every year into four bars. One small panel per ward.
- **By ward, season, and year** (`--by-year`) gives each ward its own row, with a bar for each season of each year.

## Run

From `311 service request/Dashboard/`:

```bash
python3 -m pip install -r ../../requirements.txt
python3 plot_flood_requests_by_season.py SR2019.csv SR2020.csv SR2021.csv SR2022.csv SR2023.csv SR2024.csv SR2025.csv SR2026.csv -o flood_requests_by_season.png
python3 plot_flood_requests_by_season.py SR2019.csv SR2020.csv SR2021.csv SR2022.csv SR2023.csv SR2024.csv SR2025.csv SR2026.csv --by-year -o flood_requests_by_ward_season_year.png
```

With no CSV arguments, the script uses `SR2019.csv` and `SR2020.csv` beside itself. Open `311_SR_dashboard.ipynb` in this folder to draw both charts and show the images.
