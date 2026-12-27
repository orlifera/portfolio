// Shared by the Netlify edge function and the local route, so no "@/" imports here.

export type Here = {
  city: string;
  timeZone: string;
  weather?: { temperature: number; unit: "C" | "F"; code: number; isDay: boolean };
};

type Place = { city?: string; country?: { code?: string }; latitude?: number; longitude?: number; timezone?: string };

export const home = { city: "Padua", country: { code: "IT" }, latitude: 45.4, longitude: 11.9, timezone: "Europe/Rome" };

/** The time zone and weather of a place. Only its rough position is sent on, never the visitor's IP address. */
export async function describeHere(place: Place = home): Promise<Response> {
  const known = place.city && place.timezone && place.latitude != null && place.longitude != null;
  const at = known ? place : home;
  const here: Here = { city: at.city!, timeZone: at.timezone! };
  const unit = at.country?.code === "US" ? "F" : "C";

  try {
    const query = new URLSearchParams({
      latitude: at.latitude!.toFixed(1),
      longitude: at.longitude!.toFixed(1),
      current: "temperature_2m,weather_code,is_day",
      timezone: here.timeZone,
      ...(unit === "F" && { temperature_unit: "fahrenheit" }),
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal: AbortSignal.timeout(3000) });
    if (response.ok) {
      const { current } = await response.json();
      if (typeof current?.temperature_2m === "number") {
        here.weather = { temperature: Math.round(current.temperature_2m), unit, code: current.weather_code, isDay: current.is_day === 1 };
      }
    }
  } catch {
    // The clock works without the weather.
  }

  return Response.json(here, { headers: { "Cache-Control": "private, max-age=900" } });
}
