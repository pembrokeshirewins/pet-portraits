// Shared server helpers for the iOS app kit (one backend, many weekend apps).
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

let _admin: SupabaseClient | null = null;
/** Service-role client. Server only. Never ship this key in an app. */
export function admin(): SupabaseClient {
  if (!_admin) {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set");
    _admin = createClient(url, key, { auth: { persistSession: false } });
  }
  return _admin;
}

export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

/** The app signs in anonymously with Supabase and sends its access token as a Bearer token. */
export async function requireUser(req: Request): Promise<User> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Not signed in");
  const { data, error } = await admin().auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Session expired");
  return data.user;
}

export async function appConfig(appId: string) {
  const { data, error } = await admin().from("apps").select("config").eq("id", appId).single();
  if (error || !data) throw new HttpError(400, "Unknown app");
  return data.config as { free_previews: number; products: Record<string, number>; brand_tag?: string };
}

/** Make sure the user has a profile row for this app. */
export async function ensureProfile(userId: string, appId: string) {
  await admin().from("profiles").upsert({ id: userId, app_id: appId }, { onConflict: "id", ignoreDuplicates: true });
}

export const ok = (body: unknown) => NextResponse.json(body);
export function err(e: unknown) {
  const status = e instanceof HttpError ? e.status : 500;
  if (status === 500) console.error(e);
  return NextResponse.json({ error: status === 500 ? "Something went wrong. Please try again." : (e as Error).message }, { status });
}

// Rough model costs in pence, for the per-job ledger (measured 12 Dec 2026; re-check monthly).
export const COST = { screen: 1, render: 6, review: 8.5 }; // render = GPT Image 2.5 Flare high 1024x1536 (est.)
