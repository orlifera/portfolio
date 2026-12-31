#!/usr/bin/env node
// Signs the site in to a Spotify account, once. Run it with `node scripts/spotify-connect.mjs`.
//
// Before: create an app at https://developer.spotify.com/dashboard with the redirect URI
// http://127.0.0.1:8888/callback and the Web API, and put its keys in .env.local:
//   SPOTIFY_CLIENT_ID=...
//   SPOTIFY_CLIENT_SECRET=...
// After: SPOTIFY_REFRESH_TOKEN is in .env.local too. Nothing secret is printed.
// Spotify ends the sign-in after 180 days: run this again then, and update the site's variable.
import { createServer } from "node:http";
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";

const FILE = ".env.local";
// An app made before 2025 may have another address registered: pass it as the first argument.
const REDIRECT = process.argv[2] ?? "http://127.0.0.1:8888/callback";
const HERE = new URL(REDIRECT);
const SCOPES = "user-read-currently-playing user-read-playback-state user-read-recently-played";

const text = existsSync(FILE) ? readFileSync(FILE, "utf8") : "";
const read = (name) => text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "");
const id = read("SPOTIFY_CLIENT_ID");
const secret = read("SPOTIFY_CLIENT_SECRET");
if (!id || !secret) {
  console.error(`Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in ${FILE} first.`);
  process.exit(1);
}

const state = randomBytes(16).toString("hex");
const login = `https://accounts.spotify.com/authorize?${new URLSearchParams({
  response_type: "code", client_id: id, scope: SCOPES, redirect_uri: REDIRECT, state,
})}`;

const server = createServer(async (request, response) => {
  const url = new URL(request.url, REDIRECT);
  if (url.pathname !== HERE.pathname) return response.writeHead(404).end();
  const say = (message, code = 0) => {
    response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end(message);
    console.log(message);
    server.close();
    process.exitCode = code;
  };
  if (url.searchParams.get("state") !== state || !url.searchParams.get("code")) {
    return say(`Spotify did not sign in: ${url.searchParams.get("error") ?? "the answer did not match"}.`, 1);
  }
  const answer = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code: url.searchParams.get("code"), redirect_uri: REDIRECT }),
  });
  const body = await answer.json();
  if (!answer.ok || !body.refresh_token) return say(`Spotify refused: ${body.error_description ?? body.error ?? answer.status}.`, 1);

  const line = `SPOTIFY_REFRESH_TOKEN=${body.refresh_token}`;
  const next = /^SPOTIFY_REFRESH_TOKEN=.*$/m.test(text) ? text.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line) : `${text.trimEnd()}\n${line}\n`;
  writeFileSync(FILE, next, { mode: 0o600 });
  rmSync(".env.spotify.json", { force: true }); // tokens of an earlier sign-in
  say(`Signed in. SPOTIFY_REFRESH_TOKEN is in ${FILE}. You can close this tab.`);
});

server.listen(Number(HERE.port), HERE.hostname, () => {
  console.log(`Opening Spotify. If nothing opens, go to:\n${login}`);
  execFile("open", [login], () => {});
});
