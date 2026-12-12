// POST /api/app/jobs  { appId, presetSlug, petPath, roomPath, petName? }
// Creates a job (free preview, or paid with one credit) and runs the pipeline in the background.
// The app then polls GET /api/app/jobs/:id every ~3 s (or subscribes to the row via Supabase Realtime).
import { after } from "next/server";
import { admin, requireUser, appConfig, ensureProfile, ok, err, HttpError } from "@/lib/appkit/server";
import { runJob } from "@/lib/appkit/pipeline";

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const b = await req.json();
    const appId = String(b.appId || "");
    const cfg = await appConfig(appId);
    await ensureProfile(user.id, appId);
    const db = admin();

    // Uploads must sit in the user's own folder (storage policy enforces the same on upload).
    for (const p of [b.petPath, b.roomPath]) {
      if (typeof p !== "string" || !p.startsWith(`${user.id}/uploads/`)) throw new HttpError(400, "Bad photo path");
    }
    const { data: preset } = await db.from("presets").select("id").eq("app_id", appId).eq("slug", b.presetSlug).eq("active", true).single();
    if (!preset) throw new HttpError(400, "Unknown personality");

    // Global spend guard on free previews (abuse via reinstalling = new anonymous user).
    const cap = Number(process.env.MAX_FREE_PREVIEWS_PER_DAY || 50);
    const since = new Date(Date.now() - 864e5).toISOString();
    const { count: freeToday } = await db.from("jobs").select("id", { count: "exact", head: true }).eq("is_free", true).gte("created_at", since);

    // Paid if they have a credit, otherwise free if they have one left.
    const { data: prof } = await db.from("profiles").select("credits, free_previews_used").eq("id", user.id).single();
    let isFree = false, unlocked = false;
    if ((prof?.credits ?? 0) > 0) {
      unlocked = true; // credit is spent below, after the job row exists
    } else {
      if ((freeToday ?? 0) >= cap) throw new HttpError(429, "Free previews are busy today. Please try again tomorrow.");
      const { data: claimed } = await db.rpc("claim_free_preview", { p_user: user.id, p_limit: cfg.free_previews });
      if (!claimed) throw new HttpError(402, "PAYWALL"); // app shows the paywall
      isFree = true;
    }

    const { data: ups, error: upErr } = await db.from("uploads").insert([
      { user_id: user.id, kind: "pet", path: b.petPath },
      { user_id: user.id, kind: "room", path: b.roomPath },
    ]).select("id, kind");
    if (upErr || !ups) throw upErr ?? new Error("uploads insert failed");

    const { data: job, error: jobErr } = await db.from("jobs").insert({
      user_id: user.id, app_id: appId, preset_id: preset.id,
      pet_upload: ups.find((u) => u.kind === "pet")!.id, room_upload: ups.find((u) => u.kind === "room")!.id,
      pet_name: typeof b.petName === "string" ? b.petName.slice(0, 30) : null,
      is_free: isFree,
    }).select("id").single();
    if (jobErr || !job) throw jobErr ?? new Error("job insert failed");

    if (unlocked) {
      const { data: spent } = await db.rpc("spend_credit", { p_user: user.id, p_job: job.id });
      if (!spent) throw new HttpError(402, "PAYWALL");
    }

    after(() => runJob(job.id, (cfg.brand_tag || "").replace("@", "").toUpperCase() || "PREVIEW"));
    return ok({ jobId: job.id, isFree });
  } catch (e) { return err(e); }
}

// GET /api/app/jobs?appId=...  -> the user's history
export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    const appId = new URL(req.url).searchParams.get("appId") ?? "";
    const { data } = await admin().from("jobs").select("id, status, unlocked, created_at, preset:presets(slug,title)")
      .eq("user_id", user.id).eq("app_id", appId).order("created_at", { ascending: false }).limit(50);
    return ok({ jobs: data ?? [] });
  } catch (e) { return err(e); }
}
