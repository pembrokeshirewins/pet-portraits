// Local smoke test of the app pipeline pieces (no Supabase): screen -> prompt -> GPT Image 2.5 -> Opus QC.
// Usage: npx tsx scripts/try-presets.ts <outDir> <petJpg> <roomJpg> <slug> [petName]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import sharp from "sharp";
import { screenPhotos, reviewImage } from "../lib/claude";
import { generatePainting } from "../lib/appkit/fal";
import { buildPrompt } from "../lib/appkit/baroque";

const [outDir, petPath, roomPath, slug, petName] = process.argv.slice(2);
const sql = readFileSync("supabase/migrations/0003_baroque_presets.sql", "utf8");
const block = sql.split("update public.presets set").find((b) => b.includes(`slug = '${slug}'`))!;
const field = (k: string) => {
  const m = block.match(new RegExp(`${k} = E?'((?:[^']|'')*)'`));
  return m ? m[1].replace(/''/g, "'").replace(/\\n/g, "\n") : "";
};
const titles: Record<string, string> = { professional_beggar: "The Professional Beggar", sofa_tyrant: "The Sofa Tyrant", treat_inspector: "The Treat Inspector",
  escape_artist: "The Escape Artist", attention_seeker: "The Attention Seeker", innocent_criminal: "The World's Most Innocent Criminal" };
const preset = { title: titles[slug], concept: field("concept"), caption: field("caption"), scene: field("scene") };

(async () => {
  mkdirSync(outDir, { recursive: true });
  const pet = readFileSync(petPath), room = readFileSync(roomPath);
  const t0 = Date.now();
  const sc = await screenPhotos(room, pet);
  console.log("screen", sc, Date.now() - t0, "ms");
  if (!sc.ok) return;
  const prompt = buildPrompt(preset, petName || null);
  const png = await generatePainting(prompt, pet, room);
  const jpg = await sharp(png).jpeg({ quality: 92 }).toBuffer();
  const tag = `${slug}_${petPath.split("/").pop()!.replace(".jpg", "")}`;
  writeFileSync(`${outDir}/${tag}.jpg`, jpg);
  const plaque = [petName, preset.caption].filter(Boolean) as string[];
  const rv = await reviewImage(room, jpg, { painted: true, plaque });
  writeFileSync(`${outDir}/${tag}.review.json`, JSON.stringify({ verdict: rv.verdict, issues: rv.issues, plaque, ms: Date.now() - t0 }, null, 1));
  console.log(tag, rv.verdict, rv.issues, Date.now() - t0, "ms");
})();
