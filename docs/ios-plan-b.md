# Caught Paw Handed iOS: weekend build plan (12 Dec 2026)

Reply to the "Plan B" brief. Built on today's test results (runs 1–11), not on the brief's assumptions. Figures marked *est.* are estimates.

## Update, 12 Dec 20:10: model and style changed

- **Image model: GPT Image 2.5 (Flare, high) via fal**, replacing Nano Banana 2. Runs 12–14: Gemini gives a "filtered photo" that looks photoshopped. GPT paints a real oil painting with the dog as the hero, and Adrian would pay for it.
- **Style: Baroque oil painting** from Adrian's "Paw & Place" master prompt (`prompts/baroque-master.txt`). The model paints a name + title plaque. QC checks the spelling. This reverses the no-text rule *for the plaque only* (Adrian to confirm on the captions card).
- **Room is repainted, not edited.** Still recognisable. Opus QC now allows added decor but fails on a duplicated main piece of furniture.
- **Cost per preview attempt is now about 16p** (6p render + 8.5p Opus QC + 1p Sonnet screen), down from about 25p. At 10% conversion that's £1.60 of free previews per payer instead of £2.50.
- Parked as "collection 2": the multi-panel "Main Character" adventure poster. It must avoid GTA's trade dress (panel grid, font, pink script); never use "GTA" in marketing.

## 1. The blunt version

1. **Building it is the easy part. Getting people to use it is the hard part.** The backend and app skeleton are already written (PR linked in the thread). Getting from code to first sale needs things a weekend can't speed up: Apple account checks, App Review and social accounts that need weeks to warm up.
2. **The free preview is the most expensive thing in the app.** Each free preview costs about 25p in AI (prompt writer, 1 render, Opus check, retries). If only 5% of previews turn into a purchase, you spend about £5 on previews for every paying customer, and a £9.99 pack only nets about £7 after Apple and VAT. **The business needs a preview-to-paid rate of at least 8–10%**, or a pay-first model.
3. **£300/month profit needs about 115 paying customers a month** at a 10% conversion rate. That means about 1,150 previews a month (about 38 a day) from about 100 installs a day. New Blotato-run accounts won't deliver that on their own. Treat distribution as the main risk, not the code.
4. **Building one app per weekend carries a real App Store risk.** Guideline 4.3 (spam) rejects apps that look alike from the same developer, and repeat offenders can lose their developer account. Reuse the *code* (AppKit) for each new app, never the *concept*. Ten reskinned "AI portrait of your X" apps is exactly what 4.3 targets.
5. **The brief's own advice was to validate first.** You've chosen to skip the web shop, which is fine, but the family test that's already running *is* that validation, and it's free. Don't submit to Apple until it's in (Gate A below).

## 2. Assumptions challenged (and what I changed)

| Brief says | Problem | Change |
|---|---|---|
| Cheap model (Seedream) for previews, Nano Banana for HD | We decided this morning that the preview must be the exact image they buy. A second model creates a mismatch, and likeness complaints are the category's #1 problem | One model. The preview is the real 2K image, downscaled to 768px with a watermark burned in. Unlocking costs nothing extra |
| AI cost: 20p single, 60p pack | Leaves out the Opus prompt writer and QC check, which tests showed you need (Opus caught 10/10 rejects) | About 25p per free preview and about 60p per paid credit (2 versions, QC, retries, redo allowance) *est.* |
| £3.99 single portrait | Nets £2.83. Once you pay for free previews at a realistic 5–10% conversion, it loses money | Credits at £4.99 / £9.99 (3) / £14.99 (6). Decision card in the thread |
| Pick the room, *then* the personality | Each gag needs a specific spot (table, sofa, kitchen, door), so the room photo tip depends on the personality | Flow is pet, then personality, then room photo (with a tip for that spot) |
| Tiny cardboard sign, clipboard, rope of socks, pet halfway out a window | Holding props and bodies passing through objects caused nearly every fault in runs 4–9. Text is banned | All 6 rewritten: nothing held, costumes on head/body only, legs hidden, no text. 3 are tested scenes, 3 are new and need testing |
| "Use a stock room" option | Kills the only thing that sets us apart (run 6: competitors already do generic rooms) | Cut |
| Cats | Every test so far used dogs | Dogs only in v1. Screening politely rejects other pets |
| 3 art styles | Your blind scores: photographic 4.7, illustrated 2.8 on NB2 | Photographic only |
| Exhibit A charge sheet + animated clip | Animated clip is a separate product. The AI garbles text | Clip cut. Caption card typeset by the app (decision card) |
| "Restore purchases" fixes lost purchases | Apple doesn't restore consumables | Credits are stored on the server against the user. Unlocked images get saved to Photos |
| Supabase Edge Function for generation | Edge Functions have a ~2s CPU limit, too tight for image crops and watermarking. The proven pipeline already runs on Vercel with `sharp` | Generation runs as a Vercel function (same code as the family tester). Supabase handles auth, database and storage |
| Measure conversion in TestFlight | TestFlight purchases are free sandbox purchases, so they prove nothing about willingness to pay | Real conversion only shows up after launch (Gate B) |
| Framed print upsell at £34.99 | Papello framed A4 is £22 ex VAT plus shipping, so it barely breaks even | No prints in v1. When prints are added, keep the agreed £65.99/£87.99 prices |

Kept from the brief: free preview before the paywall, no subscription, no account screen, a real support email, AI disclosure, 30-day photo deletion.

## 3. Weekend MVP (v1): screen by screen

Digital only. One style. Six personalities. UK storefront only.

1. **Onboarding:** one swipeable screen with 3 real example portraits. "Free preview first. Pay only if it's definitely your dog." AI disclosure.
2. **The suspect:** pick 1 pet photo (library). Tips: one dog, face visible, good light. Resized to 1536px on the phone.
3. **Pick their crime:** 6 cards (example image, title, one-liner).
4. **The scene of the crime:** room photo with the tip for that personality ("Stand 1–2 m from the sofa so it fills the photo"). No people.
5. **Confirm:** optional pet name, plus an explicit consent toggle for sending the photos to Google/Anthropic (Apple guideline 5.1.2(i)), plus a privacy link. Button: "Make my free preview".
6. **Generating:** a live status line ("Studying the suspect…", "Checking the evidence…"). 40–90s. Safe to leave and come back.
7. **Preview + paywall:** watermarked 768px preview, then "Use 1 credit" or buy £4.99 / £9.99 / £14.99. Rejections ("we couldn't see a dog", "there's a person in the room photo") and QC failures refund the free preview or credit automatically.
8. **Result:** full-res image (2 versions on paid jobs), Save to Photos, Share as Stories (9:16 with caption card) or feed (4:5 with corner tag), "Not my dog? Redo free" (once).
9. **Home / Case files:** new portrait button, credit balance, history.
10. **Settings:** support email (48h reply), privacy policy, "delete my data" email.

**Not in v1:** prints, Stripe, accounts / Sign in with Apple, cats, styles, animation, multi-pet, sets of 4, push notifications, Android.

## 4. What's built (in the PR)

- `supabase/migrations/0001_app_kit.sql`: a shared schema for every weekend app (`apps`, `presets`, `profiles`, `uploads`, `jobs`, `outputs`, `purchases`). Row-level security means users only read their own rows and every write goes through the server. Includes atomic credit, free-preview and purchase functions, a private bucket, and a 30-day purge.
- `supabase/migrations/0002_seed_caught_paw_handed.sql`: app config plus the **six personality prompts**.
- `app/api/app/*` (Vercel): create a job (free or credit), poll a job, free redo, unlock, verify an Apple purchase (JWS signature, `appAccountToken` = user, one grant per transaction), and a daily purge cron. `next build` passes.
- `lib/appkit/pipeline.ts`: screen photos and write the prompt (Opus), render (NB2 2K), run QC (Opus with crops), retry once, store the master plus a watermarked preview, and keep a cost ledger per job. Never shows a failed image. Refunds on failure.
- `ios/`: SwiftUI skeleton (`AppKit/` reusable plus `CaughtPawHanded/` screens) and a README with Xcode steps. **Not compiled yet** (no Xcode in my container). Expect small fixes.

Untested: the 3 new scenes (Treat Inspector, Escape Artist, Attention Seeker). Run 10 images through the existing tester before launch (about £2–3).

## 5. Unit economics against your £300/month bar

Net per sale after 20% VAT and Apple's 15% (Small Business Program): £4.99 → £3.53, £9.99 → £7.08, £14.99 → £10.62.

| Preview → paid | Free-preview cost per payer | Contribution per payer* | Payers needed for £300/month profit** | Previews/month |
|---|---|---|---|---|
| 5% | £5.00 | £0.50 | ~690 | ~13,800 |
| 10% | £2.50 | £3.00 | ~115 | ~1,150 |
| 15% | £1.67 | £3.83 | ~90 | ~600 |

\*Assumes an average net of £7 per payer, minus about £1.50 of paid generation. \*\*Includes about £45/month fixed costs (Apple £79/yr, Supabase Pro, Vercel Pro once you charge money).
If you meant £300 *revenue* rather than profit, that's only about 42 sales a month, but at 5–10% conversion it barely covers its own AI costs. Profit is the number that pays your subscriptions.

## 6. Kill criteria

- **Gate A, before submitting to Apple:** family test shows likeness ≥4/5 on at least 4 of 5 dogs, and at least 2 of 3 households say they'd pay. Fail = fix prompts, don't ship.
- **Gate B, 14 days after going live:** at least 300 free previews and preview → paid ≥8%. Under 4% = switch to pay-first with a money-back redo, or kill. 4–8% = one pricing/paywall change, then re-test for 14 days.
- **Gate C, day 60:** a run-rate of £300/month profit (about 115 payers/month), or a clear upward trend you can show by day 90. Otherwise stop marketing it and leave it running unattended only if it covers its own costs.
- **Tripwires at any time:** redo rate >35%, refund requests >5% or rating <4.0 = pause promotion and fix.
- **Spend cap:** `MAX_FREE_PREVIEWS_PER_DAY` = 25 (about £6/day max) until Gate B.
- **Portfolio rule:** start the next weekend app only once this one has passed Gate B or been killed. Otherwise you'll be maintaining (support, refunds, App Store updates) several half-alive apps around your shifts.

## 7. What genuinely can't fit in a weekend

- Apple Developer enrolment (if you don't already have it): 24–48h, sometimes longer.
- Paid Apps Agreement, banking and tax forms: IAP doesn't work in production until these are active.
- App Review: typically 1–2 days per submission. Rejections are common on first IAP/AI apps.
- Social accounts: 2–4 weeks of warm-up before reach means anything.
- Gemini credit: about £2.60 left, not enough for end-to-end testing. A £10 top-up is needed (your OK).

## 8. Setup order (who / cost)

1. **Apple Developer Program**: Adrian. £79/yr. Individual is fastest (your legal name shows as seller). An organisation needs a company and a D-U-N-S number (up to 2 weeks).
2. **App Store Connect**: Adrian. Paid Apps Agreement, UK bank, tax.
3. **Small Business Program** enrolment: Adrian. Free. Gives 15% instead of 30%.
4. **App record**: bundle id and the 3 consumable IAPs (`cph.unlock.1/3/6`). Availability **UK only** (keeps you out of the EU trader-address disclosure for now; check in App Store Connect).
5. **Supabase project**: free to start, Pro (~£20/mo) before launch. I can create it via the connector once you OK it. Run the 2 migrations and turn on anonymous sign-ins.
6. **Vercel project** for the backend from this repo, with env vars per `ios/README.md`. Hobby is fine for testing; Vercel's terms need Pro (~£16/mo) once it takes money.
7. **API keys**: reuse Gemini and Anthropic, each with a monthly spend cap. Top up Gemini.
8. **Domain + privacy policy page + support email**: domain needs your OK. I draft the policy, you approve it before it's published.
9. **ICO data protection fee**: before real customer photos arrive. Check the current tier on ico.org.uk.
10. **UK IPO trademark search** for "Caught Paw Handed": free, 10 minutes.
11. **Xcode build, then TestFlight (internal), then family, then Gate A, then submit.**
12. **Instagram + TikTok accounts**: start warming up *now*, since they have the longest lead time. Account creation needs your OK. Connect them to Blotato; I draft the posts.

## 9. Weekend timeline (from Saturday evening)

- **Sat evening (1–2h, you):** steps 1–3 if not done, Supabase + Vercel projects, env vars, migrations. Approve the Gemini top-up.
- **Sun morning (2–3h, you + me):** Xcode project from the README. I can fix compile errors through a Remote Control session on your Mac. Test purchases in the simulator with the StoreKit config file.
- **Sun afternoon:** 10 real end-to-end runs (about £3 in AI), test the 3 new scenes, pick onboarding images.
- **Sun evening:** TestFlight internal build if Apple has activated your account. Draft 2 weeks of Blotato posts.
- **Following week, unattended:** family results (Gate A), App Review, social warm-up.
