import { NextResponse } from "next/server";
import { reviewImage } from "@/lib/claude";
import { getUrl, fetchBuffer, putJson } from "@/lib/store";
import { checkCode, fail } from "@/lib/auth";

export const maxDuration = 300;

// Step 3: Opus QC. The verdict is stored but NOT shown to the tester, so their
// scores stay independent and we can measure how often the reviewer agrees with a person.
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const denied = checkCode(b.code, "TESTER_CODE");
    if (denied) return denied;
    const id = String(b.id || ""), v = Number(b.variant);
    if (!/^[\w-]+$/.test(id) || !(v >= 1 && v <= 4)) return fail("Bad request", 400);
    const [roomUrl, outUrl] = await Promise.all([getUrl(id, "room.jpg"), getUrl(id, `v${v}.jpg`)]);
    if (!roomUrl || !outUrl) return fail("Image not found", 404);
    const [room, out] = await Promise.all([fetchBuffer(roomUrl), fetchBuffer(outUrl)]);
    const t0 = Date.now();
    const review = await reviewImage(room, out);
    await putJson(id, `v${v}.review.json`, { ...review, model: "claude-opus-5-5", ms: Date.now() - t0, at: new Date().toISOString() });
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
