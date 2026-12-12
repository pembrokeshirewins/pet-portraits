// Generation pipeline for one job (switched 12 Dec 2026 after run 13):
// Sonnet screens the photos -> Adrian's Baroque master prompt + preset -> GPT Image 2.5 paints 1024x1536
// -> Opus QC with crops (painted mode: plaque must be spelled right) -> one re-render on FAIL
// -> store master + watermarked preview.
import sharp from "sharp";
import { admin, COST } from "./server";
import { screenPhotos, reviewImage } from "@/lib/claude";
import { generatePainting } from "./fal";
import { buildPrompt } from "./baroque";

const BUCKET = "private";
const MAX_ATTEMPTS_PER_VARIANT = 2;

async function download(path: string) {
  const { data, error } = await admin().storage.from(BUCKET).download(path);
  if (error || !data) throw new Error(`download ${path}: ${error?.message}`);
  return sharp(Buffer.from(await data.arrayBuffer())).rotate()
    .resize({ width: 1536, height: 1536, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
}

async function upload(path: string, buf: Buffer) {
  const { error } = await admin().storage.from(BUCKET).upload(path, buf, { contentType: "image/jpeg", upsert: true });
  if (error) throw new Error(`upload ${path}: ${error.message}`);
}

/** 768px preview with a diagonal repeating watermark burned in (screenshots keep it). */
export async function watermark(jpg: Buffer, label: string) {
  const small = await sharp(jpg).resize({ width: 768 }).toBuffer();
  const { width = 768, height = 1024 } = await sharp(small).metadata();
  const rows = Array.from({ length: 9 }, (_, i) =>
    `<text x="-200" y="${i * 150}" font-family="Helvetica, Arial" font-size="38" font-weight="700" fill="white" fill-opacity="0.38" stroke="black" stroke-opacity="0.15">${label} · PREVIEW · ${label} · PREVIEW</text>`).join("");
  const svg = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-30 ${width / 2} ${height / 2})">${rows}</g></svg>`);
  return sharp(small).composite([{ input: svg }]).jpeg({ quality: 80 }).toBuffer();
}

async function setJob(id: string, patch: Record<string, unknown>) {
  await admin().from("jobs").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
}

/** Give back the free preview or credit when we fail to deliver. */
async function refund(job: { user_id: string; is_free: boolean; unlocked: boolean }) {
  const db = admin();
  const { data: p } = await db.from("profiles").select("free_previews_used, credits").eq("id", job.user_id).single();
  if (!p) return;
  if (job.is_free) await db.from("profiles").update({ free_previews_used: Math.max(0, p.free_previews_used - 1) }).eq("id", job.user_id);
  else if (job.unlocked) await db.from("profiles").update({ credits: p.credits + 1 }).eq("id", job.user_id);
}

export async function runJob(jobId: string, brandLabel = "CAUGHT PAW HANDED") {
  const db = admin();
  const { data: job, error } = await db.from("jobs")
    .select("*, preset:presets(*), pet:uploads!jobs_pet_upload_fkey(path), room:uploads!jobs_room_upload_fkey(path)")
    .eq("id", jobId).single();
  if (error || !job) throw new Error(`job ${jobId} not found: ${error?.message}`);
  let cost = Number(job.cost_pence) || 0;

  try {
    const [pet, room] = await Promise.all([download(job.pet.path), download(job.room.path)]);

    // 1. Screen the uploads (once per job), then build the prompt from the master template.
    let prompt: string = job.prompt ?? "";
    if (!prompt) {
      await setJob(jobId, { status: "prompting" });
      const sc = await screenPhotos(room, pet);
      cost += COST.screen;
      if (!sc.ok) {
        await setJob(jobId, { status: "rejected", reject_reason: sc.reason ?? "We couldn't use those photos. Try a clear photo of one dog and a photo of the room.", cost_pence: cost });
        await refund(job);
        return;
      }
      prompt = buildPrompt(job.preset, job.pet_name);
      await setJob(jobId, { prompt, cost_pence: cost });
    }
    const plaque = [job.pet_name?.trim(), job.preset.caption ?? job.preset.title].filter(Boolean) as string[];

    // 2. Render + review. Free preview = 1 variant; paid = 2 to choose from.
    await setJob(jobId, { status: "rendering" });
    const variants = job.is_free ? 1 : 2;
    const { count: existing } = await db.from("outputs").select("id", { count: "exact", head: true }).eq("job_id", jobId);
    let attempts = job.attempts;

    const one = async (v: number) => {
      for (let a = 1; a <= MAX_ATTEMPTS_PER_VARIANT; a++) {
        attempts++;
        const png = await generatePainting(prompt, pet, room);
        cost += COST.render;
        const jpg = await sharp(png).jpeg({ quality: 92 }).toBuffer();
        await setJob(jobId, { status: "reviewing" });
        const review = await reviewImage(room, jpg, { painted: true, plaque });
        cost += COST.review;
        if (review.verdict === "PASS" || a === MAX_ATTEMPTS_PER_VARIANT) {
          if (review.verdict !== "PASS") return null; // never show a failed image
          const base = `${job.user_id}/outputs/${jobId}/v${v}`;
          await upload(`${base}.jpg`, jpg);
          await upload(`${base}.preview.jpg`, await watermark(jpg, brandLabel));
          await db.from("outputs").insert({ job_id: jobId, variant: v, full_path: `${base}.jpg`, preview_path: `${base}.preview.jpg`,
            qc_verdict: review.verdict, qc_issues: review.issues });
          return v;
        }
      }
      return null;
    };
    const start = (existing ?? 0) + 1;
    const results = await Promise.all(Array.from({ length: variants }, (_, i) => one(start + i)));
    const delivered = results.filter((x) => x !== null).length;

    if (delivered === 0) {
      await setJob(jobId, { status: "failed", attempts, cost_pence: cost,
        error: "QC rejected every attempt", reject_reason: "We couldn't get a portrait we were proud of this time. You haven't been charged. Try a different photo of the spot." });
      await refund(job);
      return;
    }
    await setJob(jobId, { status: "ready", attempts, cost_pence: cost });
  } catch (e) {
    console.error("runJob", jobId, e);
    await setJob(jobId, { status: "failed", cost_pence: cost, error: String(e).slice(0, 500),
      reject_reason: "Something went wrong on our side. You haven't been charged. Please try again." });
    await refund(job);
  }
}
