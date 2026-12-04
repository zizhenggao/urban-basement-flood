"""The flooding-request summary the web page draws its charts from.

Two parts: the counting function on a tiny frame, and the JSON saved in
web/public against the numbers of the 311 dashboard notebook. The JSON keeps
exact counts; the page divides them by the eligible homes of each ward.
"""

import importlib.util
import json
from pathlib import Path

import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[1]
DASHBOARD = ROOT / "311 service request" / "Dashboard"
JSON_PATH = ROOT / "web" / "public" / "flood_requests.json"

STREET = "On street overflow (city's responsibility)"
HOME = "Home block (property's responsibility)"
SEASONS = ["Spring", "Summer", "Fall", "Winter"]


@pytest.fixture(scope="module")
def builder():
    spec = importlib.util.spec_from_file_location(
        "build_flood_requests_json", DASHBOARD / "build_flood_requests_json.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def payload():
    return json.loads(JSON_PATH.read_text(encoding="utf-8"))


def _request(date, ward, kind, season):
    return {
        "Creation Date": date,
        "Ward": ward,
        "Service Request Type": kind,
        "season": season,
    }


def test_counts_land_in_the_right_ward_year_season_and_type(builder):
    types = [STREET, HOME]
    frame = pd.DataFrame(
        [
            _request("2019-01-10 08:00:00", "Etobicoke North (01)", STREET, "Winter"),
            _request("2019-01-11 08:00:00", "Etobicoke North (01)", STREET, "Winter"),
            _request("2019-12-15 08:00:00", "Etobicoke North (01)", HOME, "Winter"),
            _request("2020-07-02 08:00:00", "Etobicoke North (01)", HOME, "Summer"),
            _request("2020-07-03 08:00:00", "Etobicoke Centre (02)", HOME, "Summer"),
        ]
    )
    result = builder.build_payload(frame, types)
    winter, summer = result["seasons"].index("Winter"), result["seasons"].index("Summer")
    assert result["seasons"] == SEASONS
    assert result["years"] == [2019, 2020]
    assert result["total"] == 5
    ward_1 = result["wards"]["1"]
    assert ward_1[0][winter] == [2, 0]  # winter 2019: January only
    assert ward_1[1][winter] == [0, 1]  # December 2019 belongs to winter 2020
    assert ward_1[1][summer] == [0, 1]
    assert result["wards"]["2"][1][summer] == [0, 1]


def test_december_moves_to_the_next_years_winter(builder):
    frame = pd.DataFrame(
        [
            _request("2019-11-30 08:00:00", "Etobicoke North (01)", STREET, "Fall"),
            _request("2019-12-01 08:00:00", "Etobicoke North (01)", STREET, "Winter"),
            _request("2020-02-29 08:00:00", "Etobicoke North (01)", STREET, "Winter"),
        ]
    )
    result = builder.build_payload(frame, [STREET, HOME])
    fall, winter = result["seasons"].index("Fall"), result["seasons"].index("Winter")
    ward_1 = result["wards"]["1"]
    assert result["years"] == [2019, 2020]
    assert ward_1[0][fall] == [1, 0]
    assert ward_1[0][winter] == [0, 0]
    assert ward_1[1][winter] == [2, 0]  # December 2019 and February 2020


def test_check_rejects_a_missing_ward(builder):
    frame = pd.DataFrame([_request("2019-01-10 08:00:00", "Etobicoke North (01)", STREET, "Winter")])
    with pytest.raises(SystemExit, match="wards 1 to 25"):
        builder.check(builder.build_payload(frame, [STREET, HOME]))


def test_check_rejects_a_ward_without_homes(builder, payload):
    broken = {**payload, "homes": {**payload["homes"], "7": 0}}
    with pytest.raises(SystemExit, match="positive eligible-home count"):
        builder.check(broken)


def test_json_has_the_expected_shape(payload):
    assert payload["years"] == list(range(2019, 2027))
    assert payload["seasons"] == SEASONS
    assert payload["types"] == [STREET, HOME]
    assert payload["per"] == 1000
    assert sorted(int(key) for key in payload["wards"]) == list(range(1, 26))
    for table in payload["wards"].values():
        assert len(table) == 8
        for year in table:
            assert len(year) == 4
            for season in year:
                assert len(season) == 2
                assert all(isinstance(n, int) and n >= 0 for n in season)


def test_json_has_eligible_homes_for_every_ward(payload):
    assert sorted(int(key) for key in payload["homes"]) == list(range(1, 26))
    assert all(isinstance(n, int) and n > 0 for n in payload["homes"].values())


def test_json_total_matches_the_notebook(payload):
    counted = sum(n for table in payload["wards"].values() for year in table for season in year for n in season)
    assert counted == payload["total"] == 81783


def test_ward_1_matches_the_notebook_chart(payload):
    table = payload["wards"]["1"]
    by_season = [sum(sum(year[s]) for year in table) for s in range(4)]
    by_year = [sum(sum(season) for season in year) for year in table]
    winter = payload["seasons"].index("Winter")
    winter_by_year = [sum(year[winter]) for year in table]
    assert by_season == [579, 688, 462, 604]  # Spring, Summer, Fall, Winter
    assert by_year == [419, 293, 269, 269, 247, 296, 234, 306]
    assert winter_by_year == [89, 95, 47, 107, 57, 64, 61, 84]  # winter 2019 has only Jan and Feb


@pytest.mark.parametrize(
    "ward, requests, homes, rate",
    [(10, 1767, 3877, 455.8), (13, 1429, 3400, 420.3), (14, 6092, 21211, 287.2), (23, 1265, 17791, 71.1)],
)
def test_rates_per_1000_homes(payload, ward, requests, homes, rate):
    table = payload["wards"][str(ward)]
    total = sum(n for year in table for season in year for n in season)
    assert total == requests
    assert payload["homes"][str(ward)] == homes
    assert round(total / homes * payload["per"], 1) == rate
