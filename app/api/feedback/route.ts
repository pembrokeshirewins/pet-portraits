import { NextResponse } from "next/server";
import { putJson } from "@/lib/store";
import { checkCode, fail } from "@/lib/auth";

// Step 4: the tester's scores for one image.
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const denied = checkCode(b.code, "TESTER_CODE");
    if (denied) return denied;
    const id = String(b.id || ""), v = Number(b.variant);
    if (!/^[\w-]+$/.test(id) || !(v >= 1 && v <= 4)) return fail("Bad request", 400);
    const n = (x: unknown) => Math.min(5, Math.max(1, Number(x) || 0));
    await putJson(id, `v${v}.feedback.json`, {
      likeness: n(b.likeness), funny: n(b.funny), room: n(b.room),
      faults: String(b.faults || "").slice(0, 1000),
      wouldHang: b.wouldHang === true, wouldPay: ["yes", "no", "maybe"].includes(b.wouldPay) ? b.wouldPay : "unknown",
      at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
