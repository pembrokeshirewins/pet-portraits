import { NextResponse } from "next/server";
import sharp from "sharp";
import { generateImage } from "@/lib/gemini";
import { getUrl, fetchBuffer, putFile, putJson } from "@/lib/store";
import { checkCode, fail } from "@/lib/auth";

export const maxDuration = 300;

// Step 2: one variant per call (the client calls it twice in parallel).
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const denied = checkCode(b.code, "TESTER_CODE");
    if (denied) return denied;
    const id = String(b.id || ""), v = Number(b.variant);
    if (!/^[\w-]+$/.test(id) || !(v >= 1 && v <= 4)) return fail("Bad request", 400);

    const [petUrl, roomUrl, promptUrl] = await Promise.all([getUrl(id, "pet.jpg"), getUrl(id, "room.jpg"), getUrl(id, "prompt.txt")]);
    if (!petUrl || !roomUrl || !promptUrl) return fail("Session not found", 404);
    const [pet, room, promptBuf] = await Promise.all([fetchBuffer(petUrl), fetchBuffer(roomUrl), fetchBuffer(promptUrl)]);

    const t0 = Date.now();
    const png = await generateImage(promptBuf.toString("utf8"), room, pet);
    const jpg = await sharp(png).jpeg({ quality: 92 }).toBuffer();
    const meta = await sharp(jpg).metadata();
    const url = await putFile(id, `v${v}.jpg`, jpg, "image/jpeg");
    await putJson(id, `v${v}.gen.json`, { model: "gemini-3.1-flash-image", size: "2K", width: meta.width, height: meta.height, ms: Date.now() - t0, at: new Date().toISOString() });
    return NextResponse.json({ url, variant: v });
  } catch (e) { return fail(e); }
}
