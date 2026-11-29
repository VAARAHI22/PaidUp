"use client";

// Who is logged in, and keeping their profile (business details, payment
// details and saved clients) the same on every phone they log in from.

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";
import { emptyParty, type Party } from "./india";
import { KEYS, load, onSave, saveQuietly } from "./storage";

export type AccountState =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; user: User; name: string };

const LOADING: AccountState = { status: "loading" };
let state: AccountState = LOADING;
const subscribers = new Set<() => void>();
let started = false;
let pulledFor: string | null = null;

const PROFILE_KEYS = { [KEYS.business]: "business", [KEYS.payment]: "payment", [KEYS.clients]: "clients" } as const;
type ProfileColumn = (typeof PROFILE_KEYS)[keyof typeof PROFILE_KEYS];

function set(next: AccountState) {
  state = next;
  subscribers.forEach((fn) => fn());
}

function nameOf(user: User): string {
  const n = (user.user_metadata?.full_name as string | undefined)?.trim();
  return n || user.email?.split("@")[0] || "You";
}

function start() {
  if (started) return;
  started = true;
  const sb = getSupabase();
  if (!sb) {
    set({ status: "out" });
    return;
  }
  sb.auth.getSession().then(({ data }) => {
    const user = data.session?.user;
    set(user ? { status: "in", user, name: nameOf(user) } : { status: "out" });
    if (user) void pullProfile(user);
  });
  sb.auth.onAuthStateChange((_event, session) => {
    const user = session?.user;
    set(user ? { status: "in", user, name: nameOf(user) } : { status: "out" });
    if (user) void pullProfile(user);
  });
  // Copy profile changes to the account while logged in.
  onSave((key, value) => {
    const column = PROFILE_KEYS[key as keyof typeof PROFILE_KEYS];
    if (column && state.status === "in") void pushColumn(state.user.id, column, value);
  });
}

async function pushColumn(userId: string, column: ProfileColumn, value: unknown) {
  const sb = getSupabase();
  if (!sb) return;
  await sb.from("profiles").upsert({ id: userId, [column]: value, updated_at: new Date().toISOString() });
}

/** On log in: load the profile from the account (or create it from this phone's details). */
async function pullProfile(user: User) {
  if (pulledFor === user.id) return;
  pulledFor = user.id;
  const sb = getSupabase();
  if (!sb) return;
  const { data, error } = await sb
    .from("profiles")
    .select("business, payment, clients")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    pulledFor = null; // try again next time
    return;
  }
  if (data) {
    if (data.business) saveQuietly(KEYS.business, data.business);
    if (data.payment) saveQuietly(KEYS.payment, data.payment);
    if (data.clients) saveQuietly(KEYS.clients, data.clients);
    return;
  }
  // First log in: start the profile with this phone's details (and the name from sign up).
  const business = load<Party | null>(KEYS.business, null);
  const startBusiness: Party = business ?? { ...emptyParty("me"), name: (user.user_metadata?.full_name as string) ?? "" };
  if (!business) saveQuietly(KEYS.business, startBusiness);
  await sb.from("profiles").upsert({
    id: user.id,
    full_name: user.user_metadata?.full_name ?? null,
    business: startBusiness,
    payment: load(KEYS.payment, null),
    clients: load(KEYS.clients, null),
    updated_at: new Date().toISOString(),
  });
}

/** Log out and remove this account's details from the phone. */
export async function logOut() {
  const sb = getSupabase();
  await sb?.auth.signOut();
  pulledFor = null;
  saveQuietly(KEYS.business, null);
  saveQuietly(KEYS.payment, null);
  saveQuietly(KEYS.clients, null);
}

/** Use in a component: { status: "loading" | "out" | "in", user, name }. */
export function useAccount(): AccountState {
  return useSyncExternalStore(
    (fn) => {
      subscribers.add(fn);
      start();
      return () => subscribers.delete(fn);
    },
    () => state,
    () => LOADING
  );
}
