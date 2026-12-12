const MODEL = "gemini-3.1-flash-image"; // Nano Banana 2, about $0.10 per 2K image

export async function generateImage(prompt: string, roomJpeg: Buffer, petJpeg: Buffer): Promise<Buffer> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const body = {
    contents: [{
      parts: [
        { text: prompt },
        { text: "IMAGE A (room to edit):" },
        { inline_data: { mime_type: "image/jpeg", data: roomJpeg.toString("base64") } },
        { text: "IMAGE B (the dog):" },
        { inline_data: { mime_type: "image/jpeg", data: petJpeg.toString("base64") } },
      ],
    }],
    generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "3:4", imageSize: "2K" } },
  };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  const parts = j?.candidates?.[0]?.content?.parts ?? [];
  for (const p of parts) {
    const d = p.inlineData?.data ?? p.inline_data?.data;
    if (d) return Buffer.from(d, "base64");
  }
  throw new Error("Gemini returned no image: " + JSON.stringify(j).slice(0, 300));
}
