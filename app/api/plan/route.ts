import { NextResponse } from "next/server";
import sharp from "sharp";
import { randomBytes } from "crypto";
import { sceneById } from "@/lib/scenes";
import { writePrompt } from "@/lib/claude";
import { putFile, putJson, countImages, maxImages } from "@/lib/store";
import { checkCode, fail } from "@/lib/auth";

export const maxDuration = 300;

// Step 1: store the two photos, let Opus write a photo-specific prompt, return a session id.
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const denied = checkCode(b.code, "TESTER_CODE");
    if (denied) return denied;
    const scene = sceneById(b.scene);
    if (!scene) return fail("Unknown scene", 400);
    if (!b.pet || !b.room) return fail("Both photos are required", 400);

    const used = await countImages();
    if (used + 2 > maxImages()) return fail(`The test budget is used up (${used} images). Tell Adrian.`, 429);

    const toJpeg = (dataUrl: string) =>
      sharp(Buffer.from(dataUrl.split(",").pop()!, "base64")).rotate().resize({ width: 1536, height: 1536, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
    const [pet, room] = await Promise.all([toJpeg(b.pet), toJpeg(b.room)]);

    const id = new Date().toISOString().slice(0, 10) + "-" + randomBytes(4).toString("hex");
    const dogName = String(b.dogName || "the dog").slice(0, 40);
    const { prompt, usage } = await writePrompt(scene, room, pet, dogName);

    await Promise.all([
      putFile(id, "pet.jpg", pet, "image/jpeg"),
      putFile(id, "room.jpg", room, "image/jpeg"),
      putFile(id, "prompt.txt", prompt, "text/plain"),
      putJson(id, "meta.json", {
        id, tester: String(b.tester || "").slice(0, 60), dogName, scene: scene.id, sceneTitle: scene.title,
        createdAt: new Date().toISOString(), promptUsage: usage, userAgent: req.headers.get("user-agent"),
      }),
    ]);
    return NextResponse.json({ id, prompt });
  } catch (e) { return fail(e); }
}
