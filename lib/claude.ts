import Anthropic from "@anthropic-ai/sdk";
import sharp from "sharp";
import { BASE_RULES, type Scene } from "./scenes";

const MODEL = "claude-opus-5-5";
const client = new Anthropic();

type ImgBlock = { type: "image"; source: { type: "base64"; media_type: "image/jpeg"; data: string } };
const img = (b: Buffer): ImgBlock => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b.toString("base64") } });

async function shrink(b: Buffer, max: number) {
  return sharp(b).rotate().resize({ width: max, height: max, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
}

function lastJson(text: string): any {
  const i = text.lastIndexOf("{\"");
  if (i < 0) return null;
  const j = text.lastIndexOf("}");
  try { return JSON.parse(text.slice(i, j + 1)); } catch { return null; }
}

const SCREENING = `\n\nSCREENING (do this first): if IMAGE B does not clearly show exactly one dog, or IMAGE A is not a room or garden, or IMAGE A shows a person, a child, a face in a framed photo that is clearly a real family photo, a readable address, a document or anything sexual, do NOT write a prompt. Instead return only JSON on the last line: {"reject": "one short, friendly sentence telling the customer what to change"}.`;

/** Looks at the two photos and writes a room-specific generation prompt (Adrian's idea, 12 Dec). */
export async function writePrompt(scene: Pick<Scene, "title" | "furniture" | "action">, roomJpeg: Buffer, petJpeg: Buffer, dogName: string, screen = false) {
  const system = `You write prompts for an image-editing model that places a customer's dog into a photo of the customer's own room, as a humorous "dog acting like a person" portrait. You see the two photos; the image model will see them too. Your job is to make the prompt specific to THESE photos so the model gets the room right and the dog's body right.

Known failure modes of the image model, in order of frequency: (1) it invents a second bath/bed/duvet/sofa/table instead of using the existing one; (2) legs and paws: extra limbs, mangled legs, paws passing through trays, shelves and bath rims; (3) it drifts to a generic dog of the breed instead of this dog; (4) it adds text, logos or a border.

Write the prompt as follows:
- Start with the fixed rules verbatim (given below).
- Then a ROOM paragraph: describe where the key furniture is in IMAGE A (left/right, near/far, what sits on or next to it) and name the exact objects that must stay untouched. Say which existing object the dog uses and exactly where the dog goes relative to it.
- Then a DOG paragraph: describe this specific dog from IMAGE B in detail (breed mix, colours, markings on face/chest/legs, ear set, eye colour, coat length, collar) so it can't drift.
- Then the SCENE paragraph (given below), adapted so it fits this room. Keep every detail that hides the legs and paws. If something in the room makes a detail impossible, change the detail, never the leg rule.
- Finish with the fixed closing line: "Realistic photograph of this exact room with this exact dog. No text, no logos, no border, only one of each piece of furniture."
Keep it under 260 words. Return only JSON on the last line: {"prompt": "..."}${screen ? SCREENING : ""}`;
  const user = `Fixed rules:\n${BASE_RULES}\n\nScene: ${scene.title}. The dog's name is ${dogName}. Uses ${scene.furniture}.\nScene paragraph: ${scene.action}`;
  const r = await client.beta.messages.create({
    model: MODEL, max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    output_config: { effort: "medium" },
    system,
    messages: [{ role: "user", content: [
      { type: "text", text: "IMAGE A (the room):" }, img(await shrink(roomJpeg, 1200)),
      { type: "text", text: "IMAGE B (the dog):" }, img(await shrink(petJpeg, 1200)),
      { type: "text", text: user },
    ] }],
  });
  if (r.stop_reason === "refusal") throw new Error("Prompt writer declined this request");
  const text = r.content.filter((b) => b.type === "text").map((b) => (b as any).text).join("");
  const j = lastJson(text);
  if (j?.reject) return { reject: String(j.reject), prompt: "", usage: r.usage };
  if (!j?.prompt) throw new Error("Prompt writer returned no prompt");
  return { prompt: String(j.prompt), reject: undefined as string | undefined, usage: r.usage };
}

export interface Review { verdict: "PASS" | "FAIL" | "ERROR"; issues: string[]; notes?: string; usage?: unknown }

const REVIEW_SYSTEM = `You are the quality-control inspector for a print-on-demand shop that sells humorous AI-generated portraits of a customer's dog in the customer's own room. A defective print means a refund, so be strict: when in doubt, FAIL.
Known failure modes of the image generator (check every one):
1. LIMBS: extra or missing legs/paws, a leg that comes from nowhere, legs too long/short, paws attached at impossible places. Count every visible leg and paw and say where each one joins the body.
2. BODY PROPORTIONS: body too long, too big or small for the furniture, head and body not connecting naturally, two bodies.
3. OCCLUSION/PHYSICS: paws, legs or the torso passing through objects (trays, shelves, bath edges, tables), objects merging into fur, things floating, translucent leftover objects.
4. DUPLICATED FURNITURE: compare with the ORIGINAL ROOM photo. A second bath, bed, duvet, sofa or table that isn't in the original is a fail. A duvet draped over another duvet of the same pattern is a fail.
5. TEXT AND BRANDS: any readable text, letters, brand logos or trademarks on added objects is a fail. Text that is part of the original room is fine.
6. BORDERS: a frame or border baked into the image.
7. OTHER: extra animals, people, melted or garbled objects.
SPECIAL FOCUS: contact points. For EVERY visible paw and leg, describe exactly what it touches, and whether it is in front of or behind each nearby object. A leg that starts inside an object, or an object edge that runs through a leg, is a FAIL. Report each contact point before the verdict.`;

/** Opus review with the original room, the full image and four close-up crops (run 10 recipe). */
export interface ReviewOptions {
  /** Painted mode (GPT Image 2.5): the room is repainted, so added decor is fine; only duplicated main furniture fails. */
  painted?: boolean;
  /** Exact plaque lines allowed in the image; anything else readable fails, and so does a misspelling. */
  plaque?: string[];
}

const PAINTED_RULES = (plaque: string[]) => `
THIS IMAGE IS AN OIL PAINTING, NOT A PHOTO EDIT. Adjust the checklist:
- Item 4: the room is deliberately repainted with extra drapes, rugs, candles and props. That is fine. Only FAIL for a second copy of a MAIN piece of furniture (bath, bed, sofa, dining table) or a room that is no longer recognisable as the original.
- Item 5: an engraved plaque near the bottom is REQUIRED and must read exactly: ${plaque.map((l) => `"${l}"`).join(" / ")}. FAIL if it is missing, misspelled, has extra or stray characters, or if any OTHER readable text, signature or logo appears anywhere.
- Item 6: a painted ornamental plaque border is fine; a picture frame around the whole image is a FAIL.`;

export async function reviewImage(roomJpeg: Buffer, outJpeg: Buffer, opts: ReviewOptions = {}): Promise<Review> {
  const meta = await sharp(outJpeg).metadata();
  const W = meta.width ?? 1792, H = meta.height ?? 2400;
  const cw = Math.floor(W * 0.625), ch = Math.floor(H * 0.625);
  const crops: Buffer[] = [];
  for (const top of [0, H - ch]) for (const left of [0, W - cw]) {
    crops.push(await sharp(outJpeg).extract({ left, top, width: cw, height: ch }).resize({ width: 1100, height: 1100, fit: "inside" }).jpeg({ quality: 88 }).toBuffer());
  }
  const content: any[] = [
    { type: "text", text: "ORIGINAL ROOM photo (customer upload):" }, img(await shrink(roomJpeg, 1024)),
    { type: "text", text: "GENERATED IMAGE (full):" }, img(await shrink(outJpeg, 1568)),
    { type: "text", text: "Close-up crops of the generated image (top-left, top-right, bottom-left, bottom-right):" },
    ...crops.map(img),
    { type: "text", text: 'Inspect the generated image against every failure mode. Then finish with one JSON object on the last line: {"verdict":"PASS" or "FAIL","issues":["short description", ...]}' },
  ];
  const r = await client.beta.messages.create({
    model: MODEL, max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    output_config: { effort: "high" },
    system: REVIEW_SYSTEM + (opts.painted ? PAINTED_RULES(opts.plaque ?? []) : ""),
    messages: [{ role: "user", content }],
  });
  if (r.stop_reason === "refusal") return { verdict: "ERROR", issues: ["reviewer declined"], usage: r.usage };
  const text = r.content.filter((b) => b.type === "text").map((b) => (b as any).text).join("");
  const j = lastJson(text);
  if (!j?.verdict) return { verdict: "ERROR", issues: ["unparseable review"], notes: text.slice(-500), usage: r.usage };
  return { verdict: j.verdict === "PASS" ? "PASS" : "FAIL", issues: Array.isArray(j.issues) ? j.issues.map(String) : [], notes: text, usage: r.usage };
}

/** Cheap pre-check of the two uploads (Sonnet, ~1p): one dog, a real room, no people or private documents. */
export async function screenPhotos(roomJpeg: Buffer, petJpeg: Buffer): Promise<{ ok: boolean; reason?: string }> {
  const r = await client.messages.create({
    model: "claude-sonnet-5-5", max_tokens: 400,
    system: `You screen uploads for a pet-portrait app. IMAGE B must clearly show exactly one dog. IMAGE A must be a room, garden or doorway in a home. REJECT if IMAGE A shows a person, a child, a readable address, a document, or anything sexual, or if IMAGE B shows no dog or more than one dog. Reply with only JSON: {"ok": true} or {"ok": false, "reason": "one short friendly sentence telling the customer what to change"}.`,
    messages: [{ role: "user", content: [
      { type: "text", text: "IMAGE A (room):" }, img(await shrink(roomJpeg, 800)),
      { type: "text", text: "IMAGE B (pet):" }, img(await shrink(petJpeg, 800)),
    ] }],
  });
  const text = r.content.filter((b) => b.type === "text").map((b) => (b as any).text).join("");
  const j = lastJson(text) ?? (() => { try { return JSON.parse(text.trim()); } catch { return null; } })();
  if (!j) return { ok: true }; // never block a customer on a parsing hiccup; QC still runs after generation
  return { ok: !!j.ok, reason: j.reason ? String(j.reason) : undefined };
}
