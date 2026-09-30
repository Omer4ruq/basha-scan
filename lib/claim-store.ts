"use client";

import { useSyncExternalStore } from "react";
import { brand } from "./content";

// Tiny shared store: founding places claimed + the brief typed in the final CTA.
type State = { joined: boolean; draft: string };
let state: State = { joined: false, draft: "" };
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    state = { ...state, joined: localStorage.getItem("bs-claimed") === "1" };
  } catch {}
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  subs.forEach((f) => f());
}

export function claim() {
  load();
  if (state.joined) return;
  try {
    localStorage.setItem("bs-claimed", "1");
  } catch {}
  set({ joined: true });
  window.dispatchEvent(new Event("bs:claim"));
}

export function setDraft(draft: string) {
  set({ draft });
}

export function isJoined() {
  load();
  return state.joined;
}

function subscribe(f: () => void) {
  load();
  subs.add(f);
  return () => subs.delete(f);
}

const server: State = { joined: false, draft: "" };
export function useClaim() {
  const s = useSyncExternalStore(subscribe, () => state, () => server);
  return { ...s, claimed: brand.claimed + (s.joined ? 1 : 0) };
}
