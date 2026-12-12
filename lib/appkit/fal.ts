// GPT Image 2.5 (Flare) via fal.ai. Chosen 12 Dec 2026 (run 13): it paints a real oil painting with the pet
// as the hero, where Gemini gave a "filtered photo" that looked photoshopped. ~6p per 1024x1536 image at high.
const ENDPOINT = "openai/gpt-image-2.5/flare/edit";

export async function generatePainting(prompt: string, petJpeg: Buffer, roomJpeg: Buffer,
  size = { width: 1024, height: 1536 }, quality: "medium" | "high" | "xhigh" = "high"): Promise<Buffer> {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY is not set");
  const dataUrl = (b: Buffer) => `data:image/jpeg;base64,${b.toString("base64")}`;
  const r = await fetch(`https://fal.run/${ENDPOINT}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Key ${key}` },
    // Order matters: the master prompt calls the pet "Image 1" and the room "Image 2".
    body: JSON.stringify({ prompt, image_urls: [dataUrl(petJpeg), dataUrl(roomJpeg)], image_size: size, quality,
      num_images: 1, output_format: "png", sync_mode: true }),
  });
  if (!r.ok) throw new Error(`fal ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  const url: string | undefined = j?.images?.[0]?.url;
  if (!url) throw new Error("fal returned no image: " + JSON.stringify(j).slice(0, 300));
  if (url.startsWith("data:")) return Buffer.from(url.split(",", 2)[1], "base64");
  const img = await fetch(url);
  return Buffer.from(await img.arrayBuffer());
}
