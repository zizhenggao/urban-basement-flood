import type { FloodRequests } from "./api";

export type RequestStats = {
  /** Finished flooding requests per ward, all years combined (exact counts). */
  totals: Map<number, number>;
  /** Eligible homes per ward. */
  homes: Map<number, number>;
  /** Requests per `per` eligible homes (1,000), all years combined. The map is coloured by this. */
  rates: Map<number, number>;
  /** 1 is the ward with the highest rate. */
  ranks: Map<number, number>;
  /** Lowest and highest rate among the wards. */
  min: number;
  max: number;
  per: number;
  /** For example "2019 to October 2026", read from the data so it never goes stale. */
  period: string;
};

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function periodLabel(data: FloodRequests): string {
  const [year, month] = data.through.split("-").map(Number);
  return `${data.years[0]} to ${MONTH_NAMES[month - 1]} ${year}`;
}

// A rate with one decimal when it is small, none when it is large: 4.6, 71, 456.
export function formatRate(value: number): string {
  return value >= 10 ? Math.round(value).toLocaleString("en-CA") : value.toFixed(1);
}

// The same eligible-home counts are used for every year, as in the notebook charts.
export function rateOf(count: number, homes: number, per: number): number {
  return (count / homes) * per;
}

export function requestStats(data: FloodRequests): RequestStats {
  const totals = new Map<number, number>();
  const homes = new Map<number, number>();
  const rates = new Map<number, number>();
  for (const [id, table] of Object.entries(data.wards)) {
    let total = 0;
    for (const year of table) for (const season of year) for (const count of season) total += count;
    const ward = Number(id);
    totals.set(ward, total);
    const eligible = data.homes[id];
    if (eligible > 0) {
      homes.set(ward, eligible);
      rates.set(ward, rateOf(total, eligible, data.per));
    }
  }

  const ordered = [...rates.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const ranks = new Map(ordered.map(([id], index) => [id, index + 1]));
  const values = ordered.map(([, rate]) => rate);
  return { totals, homes, rates, ranks, min: Math.min(...values), max: Math.max(...values), per: data.per, period: periodLabel(data) };
}
