// Turn a typed address into the city ward that contains it.
// Boundaries are the official 25 wards in longitude and latitude.

type Ring = number[][];
type Geometry =
  | { type: "Polygon"; coordinates: Ring[] }
  | { type: "MultiPolygon"; coordinates: Ring[][] };

export type WardShape = { id: number; name: string; geometry: Geometry };
export type Place = { label: string; lon: number; lat: number; score: number };

type FeatureCollection = {
  features: { properties: { ward: number; name: string }; geometry: Geometry }[];
};

let shapesPromise: Promise<WardShape[]> | null = null;

export function loadWardShapes(): Promise<WardShape[]> {
  if (!shapesPromise) {
    shapesPromise = fetch(`${import.meta.env.BASE_URL}city-wards-4326.geojson`)
      .then((res) => {
        if (!res.ok) throw new Error("The ward boundaries did not load.");
        return res.json() as Promise<FeatureCollection>;
      })
      .then((geo) =>
        geo.features.map((feature) => ({
          id: feature.properties.ward,
          name: feature.properties.name,
          geometry: feature.geometry,
        })),
      );
  }
  return shapesPromise;
}

function pointInRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const crosses = yi > lat !== yj > lat;
    if (crosses && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function contains(lon: number, lat: number, geometry: Geometry): boolean {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some((polygon) => {
    if (!pointInRing(lon, lat, polygon[0])) return false;
    return !polygon.slice(1).some((hole) => pointInRing(lon, lat, hole));
  });
}

export function wardAt(lon: number, lat: number, shapes: WardShape[]): WardShape | null {
  return shapes.find((shape) => contains(lon, lat, shape.geometry)) ?? null;
}

type Candidate = {
  address?: string;
  score?: number;
  location?: { x: number; y: number };
};

export async function findPlaces(query: string): Promise<Place[]> {
  const params = new URLSearchParams({
    SingleLine: query,
    outFields: "Match_addr",
    outSR: "4326",
    searchExtent: "-79.64,43.58,-79.11,43.86",
    maxLocations: "5",
    f: "json",
  });
  const res = await fetch(
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${params}`,
  );
  if (!res.ok) throw new Error("The address search did not answer.");
  const data = (await res.json()) as { candidates?: Candidate[]; error?: { message?: string } };
  if (data.error) throw new Error(data.error.message || "The address search failed.");
  return (data.candidates ?? [])
    .filter((candidate) => candidate.location && candidate.address)
    .map((candidate) => ({
      label: candidate.address as string,
      lon: candidate.location!.x,
      lat: candidate.location!.y,
      score: candidate.score ?? 0,
    }));
}
