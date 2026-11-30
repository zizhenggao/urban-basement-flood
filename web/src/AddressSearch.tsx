import { useState, type FormEvent } from "react";
import { findPlaces, loadWardShapes, wardAt, type Place } from "./locate";

type Props = {
  onFound: (wardId: number, label: string) => void;
};

export default function AddressSearch({ onFound }: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [choices, setChoices] = useState<Place[]>([]);

  async function choose(place: Place) {
    setChoices([]);
    setBusy(true);
    setStatus("Finding the ward…");
    try {
      const shapes = await loadWardShapes();
      const ward = wardAt(place.lon, place.lat, shapes);
      if (!ward) {
        setStatus("That address is outside Toronto's 25 wards.");
        return;
      }
      setQuery(place.label);
      setStatus(`${place.label} is in Ward ${ward.id}, ${ward.name}.`);
      onFound(ward.id, place.label);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "The ward boundaries did not load.");
    } finally {
      setBusy(false);
    }
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (!text) return;
    setChoices([]);
    setBusy(true);
    setStatus("Looking up that address…");
    try {
      const shapes = await loadWardShapes();
      const inside = (await findPlaces(text))
        .map((place) => ({ place, ward: wardAt(place.lon, place.lat, shapes) }))
        .filter((row): row is { place: Place; ward: NonNullable<ReturnType<typeof wardAt>> } => row.ward != null);
      if (!inside.length) {
        setStatus("No Toronto address matched that search.");
        return;
      }
      const [first, second] = inside;
      const clearWinner = !second || first.place.score >= second.place.score + 3;
      if (clearWinner) {
        setQuery(first.place.label);
        setStatus(`${first.place.label} is in Ward ${first.ward.id}, ${first.ward.name}.`);
        onFound(first.ward.id, first.place.label);
      } else {
        setChoices(inside.map((row) => row.place));
        setStatus("Choose the matching address.");
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "The address search failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={search} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label className="lab" htmlFor="address">Find your ward</label>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          id="address"
          className="inp"
          value={query}
          placeholder="100 Queen Street West"
          autoComplete="street-address"
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="btn btnp" type="submit" disabled={busy || !query.trim()} style={{ flex: "none" }}>
          Search
        </button>
      </div>
      {status && <div className="note" role="status">{status}</div>}
      {choices.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {choices.map((place) => (
            <button key={`${place.label}-${place.lon}`} className="chip" type="button" onClick={() => choose(place)}>
              {place.label}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
