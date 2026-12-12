// Daily 30-day retention purge for customer uploads (UK GDPR). Wire up in vercel.json crons.
import { admin, ok, err, HttpError } from "@/lib/appkit/server";

export async function GET(req: Request) {
  try {
    if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) throw new HttpError(401, "no");
    const db = admin();
    const { data: old } = await db.from("uploads").select("id, path").lt("expires_at", new Date().toISOString()).limit(500);
    if (old?.length) {
      await db.storage.from("private").remove(old.map((u) => u.path));
      await db.from("uploads").delete().in("id", old.map((u) => u.id));
    }
    return ok({ purged: old?.length ?? 0 });
  } catch (e) { return err(e); }
}
