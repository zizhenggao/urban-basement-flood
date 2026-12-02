import { useState } from "react";
import geo from "./geo.json";
import AddressSearch from "./AddressSearch";
import type { Ward } from "./api";
import { BLUE_GRADIENT, colorForValue } from "./colors";
import { formatRate, type RequestStats } from "./requests";

type Props = {
  wards: Ward[];
  // null while the flooding-request data is loading or missing.
  stats: RequestStats | null;
  pinned: number | null;
  onPin: (id: number | null) => void;
  onPlace: (id: number, label: string) => void;
};

const NO_DATA_FILL = "#DDE4EA";
const n = (value: number) => value.toLocaleString("en-CA");

export default function MapPane({ wards, stats, pinned, onPin, onPlace }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const byId = new Map(wards.map((w) => [w.ward_id, w]));
  const pinnedShape = geo.wards.find((g) => g.id === pinned);
  const hoverShape = geo.wards.find((g) => g.id === hover);

  return (
    <section className="mapcol" aria-label="Flooding service requests map">
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "8px 20px" }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1 className="h" style={{ fontSize: 22 }}>Flooding service requests per 1,000 homes, by ward</h1>
          <div style={{ fontSize: 14, color: "#4B5D6F" }}>
            311 flooding requests marked as done in Toronto's 25 wards{stats ? `, ${stats.period}` : ""}, per 1,000 eligible
            homes. Darker blue means more requests; the label is the ward number. Search for an address, or click a ward, to see
            that ward's requests by season and year.
          </div>
        </div>
        <div style={{ width: 280, maxWidth: "100%" }}>
          <div
            style={{
              height: 14,
              borderRadius: 4,
              background: BLUE_GRADIENT,
              border: "1px solid #C6D2DB",
            }}
            aria-hidden="true"
          />
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, fontWeight: 600, marginTop: 3 }}>
            <span>
              Lowest service requests
              {stats && <span style={{ display: "block", fontWeight: 400 }}>{formatRate(stats.min)}</span>}
            </span>
            <span style={{ textAlign: "right" }}>
              Highest service requests
              {stats && <span style={{ display: "block", fontWeight: 400 }}>{formatRate(stats.max)}</span>}
            </span>
          </div>
          <div className="note" style={{ marginTop: 4 }}>
            {stats
              ? `Requests per ${n(stats.per)} eligible homes. More requests does not mean more risk: some wards report less.`
              : "Loading flooding requests…"}
          </div>
        </div>
      </div>

      <AddressSearch onFound={onPlace} />

      <div className="pane">
        <div className="stage">
          <svg
            viewBox="0 0 1000 776"
            width="100%"
            height="100%"
            role="img"
            aria-label="Toronto wards coloured from white for the fewest flooding service requests per 1,000 eligible homes to deep blue for the most. Each ward is labelled with its ward number."
            style={{ display: "block", overflow: "visible" }}
          >
            <path d={geo.lake} fill="#DCEEF3" aria-hidden="true" />
            {geo.wards.map((g) => {
              const w = byId.get(g.id);
              if (!w) return null;
              const total = stats?.totals.get(g.id);
              const rate = stats?.rates.get(g.id);
              const rank = stats?.ranks.get(g.id);
              return (
                <path
                  key={g.id}
                  className="m"
                  d={g.d}
                  fill={stats && rate != null ? colorForValue(rate, stats.min, stats.max) : NO_DATA_FILL}
                  onClick={() => onPin(pinned === g.id ? null : g.id)}
                  onMouseEnter={() => setHover(g.id)}
                  onMouseLeave={() => setHover(null)}
                >
                  <title>
                    {rate != null && total != null
                      ? `Ward ${w.ward_id} ${w.ward_name}, ${formatRate(rate)} flooding requests per 1,000 homes (${n(total)} requests), #${rank} of ${wards.length}`
                      : `Ward ${w.ward_id} ${w.ward_name}`}
                  </title>
                </path>
              );
            })}
            {hoverShape && hoverShape !== pinnedShape && <path className="mhov mhov-hover" d={hoverShape.d} />}
            {pinnedShape && <path className="mhov" d={pinnedShape.d} />}
          </svg>
          {geo.wards.map((g) => {
            const w = byId.get(g.id);
            if (!w) return null;
            return (
              <span key={g.id} className="lblh" style={{ left: `${g.x / 10}%`, top: `${g.y / 7.76}%` }}>
                W{w.ward_id}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
