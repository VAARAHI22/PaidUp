import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The Supabase connection used for log in, sign up and saving your profile.
// The URL and publishable key are meant to be public; Row Level Security keeps each user's data private.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

/** The Supabase client, or null if it isn't set up (the app then works without accounts). */
export function getSupabase(): SupabaseClient | null {
  if (typeof window === "undefined" || !url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}

/** Plain-English messages for common Supabase errors. */
export function friendlyAuthError(message: string | undefined): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("invalid login credentials")) return "Wrong email or password. Please try again.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "An account with this email already exists. Please log in instead.";
  if (m.includes("password") && (m.includes("at least") || m.includes("short") || m.includes("weak")))
    return "Please use a password of at least 8 characters.";
  if (m.includes("email") && m.includes("invalid")) return "Please enter a valid email address.";
  if (m.includes("not confirmed")) return "Please confirm your email first. Check your inbox for the link.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Too many tries. Please wait a minute and try again.";
  if (m.includes("fetch") || m.includes("network")) return "No internet connection. Please check and try again.";
  return message || "Something went wrong. Please try again.";
}
