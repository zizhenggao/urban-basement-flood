// The text of "About and limits". It describes what the page shows today: the map and the
// charts of 311 flooding requests per 1,000 eligible homes. The Outreach agent is hidden, so
// it is not mentioned here. The period and the last date come from the data, so they never go
// stale. When the agent comes back, write its description again (the old one said
// "machine learning", which is wrong: the outreach score is plain arithmetic on ranks).
import type { FloodRequests } from "./api";
import { periodLabel } from "./requests";

const LICENCE_URL = "https://www.toronto.ca/city-government/data-research-maps/open-data/open-data-licence/";
const DATASET_311_URL = "https://open.toronto.ca/dataset/311-service-requests-customer-initiated/";
const DATASET_WARDS_URL = "https://open.toronto.ca/dataset/city-wards/";
const FEEDBACK_EMAIL = "stopthefloodsto@gmail.com";

// The two series of the charts, as DISPLAY_NAME groups them in
// "311 service request/Dashboard/plot_flood_requests_by_season.py". Keep both in step.
const REQUEST_GROUPS = [
  {
    name: "On street overflow (city's responsibility)",
    types: [
      "Catch Basin - Blocked / Flooding",
      "Catch basin (Storm) - Overflowing",
      "Maintenance Hole - Overflowing",
      "Road Water Ponding",
      "Sewer main-Backup",
    ],
  },
  { name: "Home block (property's responsibility)", types: ["Sewer Service Line-Blocked"] },
];

const list = { margin: "0 0 14px", paddingLeft: 20, fontSize: 14 } as const;
const heading = { margin: "0 0 6px", fontSize: 16 } as const;
const paragraph = { margin: "0 0 14px", fontSize: 14 } as const;

// For example "October 31, 2026".
function throughLabel(data: FloodRequests): string {
  return new Date(`${data.through}T00:00:00`).toLocaleDateString("en-CA", { dateStyle: "long" });
}

type Props = { onClose: () => void; data: FloodRequests | null };

export default function About({ onClose, data }: Props) {
  const period = data ? periodLabel(data) : "the latest 311 files";
  const through = data ? throughLabel(data) : "the latest 311 files";
  const [firstYear, secondYear] = data?.years ?? [];
  return (
    <div className="drawer">
      <div className="dpanel" role="dialog" aria-label="About and limits">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <h2 className="h" style={{ fontSize: 22, flex: 1 }}>About and limits</h2>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
        <p style={{ margin: "0 0 14px", padding: "12px 14px", borderRadius: 8, background: "#0B2545", color: "#fff", fontWeight: 600 }}>
          This map shows how many basement-flooding requests residents made to Toronto's 311 in each ward, for every 1,000
          eligible homes. It does not predict floods, and it never decides who is eligible for the subsidy.
        </p>

        <h3 style={heading}>How to read it</h3>
        <p style={paragraph}>
          Colour shows each ward's 311 flooding requests marked as done per 1,000 eligible homes, from {period}. The
          darker the blue, the more requests; white is the fewest. Click a ward to see its requests by season and by year,
          stacked by request type. The bars in the charts are requests per 1,000 eligible homes. December belongs to the next
          year's winter.
          {secondYear
            ? ` Winter ${secondYear} is Dec ${firstYear}–Feb ${secondYear}, and Winter ${firstYear} has only Jan–Feb because the data starts in ${firstYear}.`
            : ""}{" "}
          Each ward's charts use their own vertical axis, so read the numbers on the axis when comparing wards.
        </p>

        <h3 style={heading}>Why per 1,000 homes</h3>
        <p style={paragraph}>
          A ward with more houses files more 311 requests even when each house is equally likely to flood, so the raw count
          mostly shows how big the ward is. Dividing by the ward's eligible homes shows how common the problem is. Eligible
          homes are houses, duplexes and triplexes, and the same June 2025 count is used for every year.
        </p>

        <h3 style={heading}>Request types</h3>
        <p style={{ margin: "0 0 6px", fontSize: 14 }}>The charts group six 311 service types into two series:</p>
        <ul style={list}>
          {REQUEST_GROUPS.map((group) => (
            <li key={group.name}>
              <strong>{group.name}:</strong> {group.types.join("; ")}.
            </li>
          ))}
        </ul>

        <h3 style={heading}>Data sources</h3>
        <ul style={list}>
          <li>
            City of Toronto Open Data:{" "}
            <a href={DATASET_311_URL} target="_blank" rel="noreferrer">311 Service Requests – Customer Initiated</a>, yearly
            files from {period}. Only requests the City marked as done are counted (their status was "Closed"
            until 2021 and "Completed" from 2022), for the six request types listed above.
          </li>
          <li>
            City of Toronto Open Data:{" "}
            <a href={DATASET_WARDS_URL} target="_blank" rel="noreferrer">City Wards</a>, 25-ward model (outlines simplified
            for display).
          </li>
          <li>
            Contains information licensed under the{" "}
            <a href={LICENCE_URL} target="_blank" rel="noreferrer">Open Government Licence – Toronto</a>.
          </li>
          <li>
            City of Toronto Basement Flooding Protection Program (BFPP) summary, June 2025 ward profiles: the count of
            eligible homes (properties with and without a flood-protection device) that turns each count into a rate.
          </li>
        </ul>

        <h3 style={heading}>Known limits</h3>
        <ul style={list}>
          <li>
            A request is a report, not a confirmed flood. After it is made, the City division that handles it may find it
            invalid or change its type.
          </li>
          <li>
            Not every flooding problem reaches 311. The data holds only the requests that 311 creates for some City
            divisions, leaves out requests created by City crews, and includes only requests with a location the City could
            validate. Wards where fewer people report can look safer than they are, so more requests does not mean more risk.
          </li>
          <li>
            The rate is an approximation. It divides by eligible homes (houses, duplexes and triplexes, counted once in
            June 2025), but requests can come from any building, so wards with many apartment buildings can show high rates.
            The age of the sewers also plays a part.
          </li>
          <li>
            Only requests marked as done are counted. Cancelled and still-open requests are left out, so the most recent months
            are undercounted. The data is published monthly, statuses keep changing, and this page uses files up to{" "}
            {through}.
          </li>
          <li>A ward total can hide streets with very different conditions.</li>
        </ul>

        <h3 style={heading}>Send your feedback</h3>
        <p style={{ margin: 0, fontSize: 14 }}>
          Spot an error in a word, a figure or a policy detail? Write to the team at{" "}
          <a href={`mailto:${FEEDBACK_EMAIL}`}>{FEEDBACK_EMAIL}</a>.
        </p>
      </div>
    </div>
  );
}
