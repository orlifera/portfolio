"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Listening } from "@/lib/listening";

const EVERY = 15_000;

let listening: Listening | null = null;
let watchers = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

async function ask() {
  try {
    // While developing `?demo=` is passed on, so a state can be looked at.
    const demo = process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).get("demo");
    const response = await fetch(`/api/listening${demo ? `?demo=${encodeURIComponent(demo)}` : ""}`);
    if (response.ok) listening = await response.json();
  } catch {
    // Keep what was on.
  }
  listening ??= { state: "off", at: Date.now() };
  listeners.forEach((listener) => listener());
}

const whenShown = () => {
  if (!document.hidden) ask();
};

function start() {
  ask();
  timer = setInterval(whenShown, EVERY);
  document.addEventListener("visibilitychange", whenShown);
}

function stop() {
  clearInterval(timer);
  document.removeEventListener("visibilitychange", whenShown);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** What is on the turntable. Null until it is known. It only asks while `watching`. */
export function useListening(watching: boolean) {
  useEffect(() => {
    if (!watching) return;
    if (++watchers === 1) start();
    return () => {
      if (--watchers === 0) stop();
    };
  }, [watching]);
  return useSyncExternalStore(subscribe, () => listening, () => null);
}

/** How far into the song it is now, carried forward from the server's answer. */
export function progressOf(listening: Listening | null, now = Date.now()) {
  if (!listening || (listening.state !== "playing" && listening.state !== "paused")) return 0;
  const since = listening.state === "playing" ? Math.min(Math.max(now - listening.at, 0), 60_000) : 0;
  return Math.min(listening.progressMs + since, listening.track.durationMs || Infinity);
}
