import { connection } from "next/server";
import { FRESH_SECONDS, getListening, type Listening, type Track } from "@/lib/listening";

const sample: Track = {
  title: "Saltwater",
  artists: "Low Tide Club",
  album: "Saltwater",
  cover: "/look/label.webp",
  url: "https://open.spotify.com",
  durationMs: 214_000,
};

/** While developing, `?demo=playing|paused|last|off` shows a state without a Spotify account. */
function demo(state: string | null): Listening | null {
  if (process.env.NODE_ENV === "production") return null;
  const at = Date.now();
  if (state === "playing" || state === "paused") return { state, track: sample, progressMs: 62_000, at };
  if (state === "last") return { state, track: sample, playedAt: new Date(at - 2 * 3_600_000).toISOString(), at };
  if (state === "off") return { state, at };
  return null;
}

export async function GET(request: Request) {
  await connection();
  const listening = demo(new URL(request.url).searchParams.get("demo")) ?? (await getListening());
  return Response.json(listening, {
    headers: {
      // One answer serves every visitor for a few seconds, so Spotify is asked by the site, not by each of them.
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control": `public, s-maxage=${FRESH_SECONDS}, stale-while-revalidate=${FRESH_SECONDS * 2}`,
    },
  });
}
