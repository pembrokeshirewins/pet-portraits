// POST /api/app/jobs/:id/unlock -> spend one credit to unlock the free preview's full-res image.
import { admin, requireUser, ok, err, HttpError } from "@/lib/appkit/server";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req);
    const { id } = await ctx.params;
    const { data: spent, error } = await admin().rpc("spend_credit", { p_user: user.id, p_job: id });
    if (error) throw error;
    if (!spent) throw new HttpError(402, "PAYWALL");
    return ok({ unlocked: true });
  } catch (e) { return err(e); }
}
