// POST /api/app/purchases  { appId, signedTransaction }
// The app sends StoreKit 2's JWS (Transaction.jsonRepresentation is NOT enough: send the verification
// result's jwsRepresentation). We verify Apple's signature server-side, check the transaction belongs to
// this user (appAccountToken = Supabase user id), and grant credits exactly once per transaction.
import { SignedDataVerifier, Environment } from "@apple/app-store-server-library";
import { admin, requireUser, appConfig, ensureProfile, ok, err, HttpError } from "@/lib/appkit/server";

function verifier(env: Environment) {
  const roots = (process.env.APPLE_ROOT_CAS_B64 || "").split(",").filter(Boolean).map((b) => Buffer.from(b, "base64"));
  if (!roots.length) throw new Error("APPLE_ROOT_CAS_B64 not set (base64 of AppleRootCA-G3.cer)");
  const bundleId = process.env.APPLE_BUNDLE_ID!;
  const appAppleId = env === Environment.PRODUCTION ? Number(process.env.APPLE_APP_ID) : undefined;
  return new SignedDataVerifier(roots, true, env, bundleId, appAppleId);
}

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const { appId, signedTransaction } = await req.json();
    if (typeof signedTransaction !== "string") throw new HttpError(400, "Missing transaction");
    const cfg = await appConfig(String(appId));
    await ensureProfile(user.id, String(appId));

    // Try production first, then sandbox (TestFlight and App Review use sandbox).
    let tx;
    try { tx = await verifier(Environment.PRODUCTION).verifyAndDecodeTransaction(signedTransaction); }
    catch { tx = await verifier(Environment.SANDBOX).verifyAndDecodeTransaction(signedTransaction); }

    if (tx.revocationDate) throw new HttpError(409, "This purchase was refunded");
    if (tx.appAccountToken?.toLowerCase() !== user.id.toLowerCase()) throw new HttpError(403, "Purchase belongs to another account");
    const credits = cfg.products[tx.productId!];
    if (!credits) throw new HttpError(400, "Unknown product");

    const { data: balance, error } = await admin().rpc("grant_purchase", {
      p_user: user.id, p_app: appId, p_product: tx.productId, p_tx: tx.transactionId,
      p_otx: tx.originalTransactionId, p_credits: credits, p_env: tx.environment,
    });
    if (error) throw error;
    return ok({ credits: balance }); // the app calls transaction.finish() only after this succeeds
  } catch (e) { return err(e); }
}
