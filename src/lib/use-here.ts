"use client";

import { useSyncExternalStore } from "react";
import { home, type Here } from "@/lib/here";

const fallback: Here = { city: home.city, timeZone: home.timezone };

let here: Here | null = null;
let asked = false;
const listeners = new Set<() => void>();

async function ask() {
  try {
    const response = await fetch("/api/here");
    here = response.ok ? await response.json() : fallback;
  } catch {
    here ??= fallback;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!asked) {
    asked = true;
    ask();
    setInterval(() => { if (!document.hidden) ask(); }, 15 * 60_000);
  }
  return () => { listeners.delete(listener); };
}

/** Where the visitor is, and the weather there. Null until it is known. */
export const useHere = () => useSyncExternalStore(subscribe, () => here, () => null);
