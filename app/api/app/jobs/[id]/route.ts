// GET /api/app/jobs/:id -> status, reject reason, preview URLs, and full-res URLs once unlocked.
import { after } from "next/server";
import { admin, requireUser, ok, err, HttpError } from "@/lib/appkit/server";
import { runJob } from "@/lib/appkit/pipeline";

export const maxDuration = 300;

const TTL = 60 * 60; // signed URLs last 1 hour

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req);
    const { id } = await ctx.params;
    const db = admin();
    const { data: job } = await db.from("jobs")
      .select("id, status, unlocked, redos_left, reject_reason, pet_name, preset:presets(slug, title, caption)")
      .eq("id", id).eq("user_id", user.id).single();
    if (!job) throw new HttpError(404, "Not found");

    const { data: outs } = await db.from("outputs").select("variant, full_path, preview_path").eq("job_id", id).order("variant");
    const sign = async (p: string) => (await db.storage.from("private").createSignedUrl(p, TTL)).data?.signedUrl ?? null;
    const outputs = await Promise.all((outs ?? []).map(async (o) => ({
      variant: o.variant,
      previewUrl: await sign(o.preview_path),
      fullUrl: job.unlocked ? await sign(o.full_path) : null,
    })));
    return ok({ ...job, outputs });
  } catch (e) { return err(e); }
}

// POST /api/app/jobs/:id  { action: "redo" } -> "not my pet? redo free" (once per job, unlocked jobs only)

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req);
    const { id } = await ctx.params;
    const db = admin();
    const { data: job } = await db.from("jobs").select("id, unlocked, redos_left, status").eq("id", id).eq("user_id", user.id).single();
    if (!job) throw new HttpError(404, "Not found");
    if (!job.unlocked) throw new HttpError(402, "PAYWALL");
    if (job.redos_left < 1) throw new HttpError(409, "You've used the free redo on this one.");
    if (job.status !== "ready") throw new HttpError(409, "Still working on it.");
    // A redo re-writes the prompt from scratch (likeness complaints usually need a new pet description).
    await db.from("jobs").update({ redos_left: job.redos_left - 1, prompt: null, status: "queued" }).eq("id", id);
    after(() => runJob(id));
    return ok({ jobId: id });
  } catch (e) { return err(e); }
}
