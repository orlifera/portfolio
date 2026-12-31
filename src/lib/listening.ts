// What Orlando's Spotify account is playing. Server only: it holds the account's keys.
import { readFile, writeFile } from "node:fs/promises";

export type Track = {
  title: string;
  artists: string;
  album: string;
  cover?: string;
  url?: string;
  durationMs: number;
};

/** `at` is the server's clock when Spotify answered, so the page can carry the progress forward. */
export type Listening =
  | { state: "playing" | "paused"; track: Track; progressMs: number; at: number }
  | { state: "last"; track: Track; playedAt: string; at: number }
  | { state: "off"; at: number };

/** How long one answer serves every visitor. */
export const FRESH_SECONDS = 10;

// ---------- Tokens ----------
// Spotify may replace the refresh token when it is used, and then the old one stops working.
// So the one in SPOTIFY_REFRESH_TOKEN is only where things start: the one in use is kept
// in Netlify Blobs on the site and in a git-ignored file on this machine.

type Tokens = { seed: string; refresh: string; access?: string; expires?: number };

const TOKEN_FILE = ".env.spotify.json";
let tokens: Tokens | null = null;

async function blobs() {
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name: "spotify", consistency: "strong" });
}

/** The store must never hold the answer back: after a moment, go on without it. */
function soon<T>(work: Promise<T>): Promise<T> {
  return Promise.race([
    work,
    new Promise<T>((_, refuse) => setTimeout(() => refuse(new Error("The token store did not answer")), 2500)),
  ]);
}

async function loadTokens(): Promise<Tokens | null> {
  try {
    return (await soon(blobs().then((store) => store.get("tokens", { type: "json" })))) as Tokens | null;
  } catch {
    // Not on Netlify.
  }
  try {
    return JSON.parse(await readFile(TOKEN_FILE, "utf8"));
  } catch {
    return null;
  }
}

async function saveTokens(value: Tokens) {
  try {
    await soon(blobs().then((store) => store.setJSON("tokens", value)));
    return;
  } catch {
    // Not on Netlify.
  }
  await writeFile(TOKEN_FILE, JSON.stringify(value), { mode: 0o600 }).catch(() => {
    // If Spotify replaced the refresh token, it is lost when this copy of the site stops.
    console.error("[listening] The tokens could not be stored");
  });
}

function keys() {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: seed } = process.env;
  return id && secret && seed ? { id, secret, seed } : null;
}

async function refresh(account: NonNullable<ReturnType<typeof keys>>, current: Tokens) {
  return fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${account.id}:${account.secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: current.refresh }),
    signal: AbortSignal.timeout(4000),
    cache: "no-store",
  });
}

async function accessToken(account: NonNullable<ReturnType<typeof keys>>, force = false): Promise<string> {
  let current = tokens ?? (await loadTokens());
  // A new SPOTIFY_REFRESH_TOKEN means a new sign-in: start again from it.
  if (!current || current.seed !== account.seed) current = { seed: account.seed, refresh: account.seed };
  if (!force && current.access && (current.expires ?? 0) > Date.now() + 60_000) {
    tokens = current;
    return current.access;
  }

  let response = await refresh(account, current);
  if (response.status === 400) {
    // Another copy of the site may have used this token first: take the one it stored.
    const stored = await loadTokens();
    if (stored && stored.seed === account.seed && stored.refresh !== current.refresh) {
      current = stored;
      response = await refresh(account, current);
    }
  }
  if (!response.ok) throw new Error(`Spotify refused the refresh token (${response.status})`);

  const body = await response.json();
  tokens = {
    seed: account.seed,
    refresh: body.refresh_token ?? current.refresh,
    access: body.access_token,
    expires: Date.now() + body.expires_in * 1000,
  };
  await saveTokens(tokens);
  return body.access_token;
}

// ---------- Spotify ----------

class Busy extends Error {
  constructor(public seconds: number) {
    super("Spotify asked to wait");
  }
}

async function spotify(account: NonNullable<ReturnType<typeof keys>>, path: string) {
  const ask = async (force: boolean) =>
    fetch(`https://api.spotify.com/v1${path}`, {
      headers: { Authorization: `Bearer ${await accessToken(account, force)}` },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
  let response = await ask(false);
  if (response.status === 401) response = await ask(true);
  if (response.status === 429) throw new Busy(Number(response.headers.get("Retry-After")) || 30);
  return response;
}

type Named = { name?: string };
type Item = {
  type?: string;
  name?: string;
  duration_ms?: number;
  external_urls?: { spotify?: string };
  artists?: Named[];
  album?: Named & { images?: { url: string }[] };
  show?: Named;
  images?: { url: string }[];
};

function describe(item: Item | null | undefined): Track | null {
  if (!item?.name) return null;
  const episode = item.type === "episode";
  return {
    title: item.name,
    artists: episode ? (item.show?.name ?? "") : (item.artists ?? []).map((artist) => artist.name).filter(Boolean).join(", "),
    album: episode ? "Podcast" : (item.album?.name ?? ""),
    // Widest first: 640 pixels, enough for the sleeve on a dense screen.
    cover: (episode ? item.images : item.album?.images)?.[0]?.url,
    url: item.external_urls?.spotify,
    durationMs: item.duration_ms ?? 0,
  };
}

async function ask(account: NonNullable<ReturnType<typeof keys>>): Promise<Listening> {
  const at = Date.now();

  const now = await spotify(account, "/me/player/currently-playing?additional_types=episode");
  if (now.status === 200) {
    const body = await now.json();
    const track = describe(body.item);
    if (track) {
      return { state: body.is_playing ? "playing" : "paused", track, progressMs: body.progress_ms ?? 0, at };
    }
  } else if (now.status !== 204) {
    throw new Error(`Spotify answered ${now.status}`);
  }

  // Nothing on: show the last song instead.
  const recent = await spotify(account, "/me/player/recently-played?limit=1");
  if (recent.ok) {
    const [last] = (await recent.json()).items ?? [];
    const track = describe(last?.track);
    if (track) return { state: "last", track, playedAt: last.played_at, at };
  }
  return { state: "off", at };
}

let answer: { value: Listening; until: number } | null = null;
let asking: Promise<Listening> | null = null;

/** What is on now, or the last song. Never throws: without keys or an answer, the turntable is off. */
export async function getListening(): Promise<Listening> {
  if (answer && answer.until > Date.now()) return answer.value;
  const account = keys();
  if (!account) return { state: "off", at: Date.now() };

  asking ??= ask(account)
    .then((value) => {
      answer = { value, until: Date.now() + FRESH_SECONDS * 1000 };
      return value;
    })
    .catch((error) => {
      console.error("[listening]", error instanceof Error ? error.message : error);
      const wait = error instanceof Busy ? error.seconds : 30;
      // A song that was on two minutes ago is no longer news.
      const value: Listening = answer && answer.value.state !== "playing" ? answer.value : { state: "off", at: Date.now() };
      answer = { value, until: Date.now() + wait * 1000 };
      return value;
    })
    .finally(() => {
      asking = null;
    });
  return asking;
}
