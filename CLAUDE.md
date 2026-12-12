# Pet & Place: CLAUDE.md

Working title: **Pet & Place** (the concept mockup says "pet persona."; the name is undecided).
Owner: Adrian. Day-to-day operator: Claude, inside the guardrails below.
Status: pre-launch. Nothing is built, no accounts exist, and there are no customers yet.

## 1. What the business is

AI-generated, print-on-demand pet portraits, sold first in the UK. The US comes later, and only once the UK has proven the concept (see section 9).

**Differentiator:** the customer uploads **two photos**: their pet, and the spot in their home where that pet spends its time. The artwork shows *their* pet in *their* actual place, acting out a humorous "personality". Generic pet-portrait sellers can't do this.

Brand voice: warm, cheeky, British humour. "A little bit of mischief. A whole lot of personality." Humour and uniqueness lead every piece of marketing.

## 2. Customer flow (MVP)

1. **Upload 2 photos:** the pet, and the place.
2. **Pick a personality:**

| Personality | Scene |
|---|---|
| The Professional Beggar | Strategically positioned beside the dining table |
| The Sofa Tyrant | Occupying the customer's actual sofa |
| The Treat Inspector | Investigating the kitchen or treat cupboard |
| The Escape Artist | Planning an escape through their actual garden |
| The Attention Seeker | Centre stage in the living room |
| The World's Most Innocent Criminal | Sitting beside the evidence of their latest crime |

3. **Pick an art style:** Fine art / Illustrated / Photographic.
4. **Personalise (optional):** pet name and/or caption.
5. **Pick a product**, then **5b, a frame** if it's a framed product.
6. **Approve the watermarked preview.**
7. **Pay:** Stripe, with Apple Pay and Google Pay through Stripe.
8. The final image is generated, sent to Papello, printed, and shipped. Tracking emails go out under our brand.

## 3. Pricing (agreed 12 Dec 2026, see docs/price-list-mvp.md)

MVP range: A4 and A3, unframed or framed. Frames come in Black, White or Wood. Paper: Enhanced Archival Matte 230gsm.

| Offering | List price | Papello cost ex VAT |
|---|---|---|
| Digital artwork | £16.99 | none |
| A4 print | £27.99 | £4.50 |
| A3 print | £38.99 | £6.50 |
| Framed A4 | £65.99 | £22.00 |
| Framed A3 | £87.99 | £32.00 |
| Additional pet | +£9.99 | none |
List prices include about 10% headroom because most customers are expected to use a 10% code. One code per order.
Shipping: £3.42 RM Tracked 48 (website figure, confirm via the quote API).

Before launch, check every price against Papello's base cost plus shipping, Stripe fees, image API costs, and discount stacking (section 7). **Target: at least 50% gross margin after the worst-case discount.** Write the margin table to `docs/unit-economics.md`.

## 4. Tech stack

| Layer | Tool | Notes |
|---|---|---|
| Front end | Simple web UI (mockup: "pet persona." beta concept) | Mobile first. Hosting TBD (Vercel is connected). |
| Orchestration | **n8n** | Runs every workflow below. |
| Image generation | **One model only** (Nano Banana; confirm in step 1 testing) | Generate once at full res. Preview = the same image downscaled + watermarked, so the customer approves exactly what gets printed. |
| Payments | Stripe (Checkout, Apple Pay, Google Pay) | |
| Print and ship | **Papello** API | UK print on demand, ships in 24–48h. |
| Transactional email | **Resend** | Branded order, preview, and tracking emails. |
| Social | **Blotato** + manual posts | |
| Storage/DB | TBD (Supabase is connected) | Orders, uploads, generated images. |

### n8n workflows (planned)
1. **Preview:** form submit → store uploads → build prompt (personality + style + name) → generate full-res image (store privately) → downscale + watermark → show to customer and email a link.
2. **Checkout:** customer approves → Stripe Checkout → `checkout.session.completed` webhook.
3. **Fulfil:** paid → take the stored full-res image (no re-generation) → upscale to print DPI → QC check → Papello `POST /v1/orders` (or a digital download link for digital orders).
4. **Tracking:** Papello `order.shipped` webhook → Resend branded "on its way" email with tracking link. Daily fallback poll of `GET /v1/orders/{id}` for any order stuck in `processing` for more than 3 days.
5. **Marketing:** discount codes, referral codes, Blotato scheduling.

### Papello facts (checked 12 Dec 2026, re-verify before building)
- Bearer auth, with `test_` and `live_` keys. Test orders are not fulfilled and not charged.
- `POST /v1/orders`, `POST /v1/quote`, `GET /v1/orders/{orderId}` (returns `shipments[]` and `shippingInfo`).
- Statuses: pending, held, processing, completed, shipped, failed, cancelled.
- **Webhook `order.shipped` includes tracking.** So yes, our own branded tracking emails through Resend are feasible.
- Custom packing slip PDF supported. A third-party review says parcels ship under our business name with no Papello branding. **Confirm in writing that Papello does not email our customers itself.**
- Docs: https://papello.com/api-docs

## 5. Known risks (do not ignore)

1. **Preview/final mismatch: RESOLVED 2026-12-12.** One model, one generation. The preview is a downscaled, watermarked copy of the print file. Trade-off: every preview costs a full-quality generation, including for people who never buy, so watch the cost per paid order.
2. **Pet likeness.** People will return a portrait that "doesn't look like my dog". Test with at least 20 real pet/home pairs per style before launch. Track the re-render rate.
3. **Home photos are personal data (UK GDPR).** Interiors can reveal address, valuables, and family. A privacy policy, retention limit (e.g. delete uploads 30 days after delivery), and secure storage are mandatory. Check each image API's data retention and training terms, especially ByteDance's.
4. **Refunds.** Personalised goods are generally exempt from the 14-day cancellation right (Consumer Contracts Regulations), but faulty or misdescribed goods are not. Write a clear "we'll re-render or reprint if…" policy.
5. **Discount stacking.** Welcome 10% + Blue Light 10% + referral could eat the margin. One code per order unless the owner decides otherwise.
6. **Print quality.** AI output must be upscaled to about 300 DPI at A3 (3508×4961 px). Check it before sending to Papello.

## 6. Guardrails: what Claude may do alone vs. needs Adrian's approval

**Claude may do alone:** write code, docs, and copy; build and test n8n workflows in test mode; generate test images; draft social posts; research suppliers; update this file and `docs/`.

**Needs Adrian's explicit OK first:**
- Spending money of any kind (API credits above the agreed budget, ads, subscriptions, domains).
- Anything customer-facing going live: publishing posts, sending emails to real customers, switching Papello or Stripe to live keys.
- Refunds, price changes, new discount codes.
- Creating, renaming, or deleting social or business accounts.
- Legal text (T&Cs, privacy policy) before publishing.
- Applying to discount clubs (Blue Light Card, etc.) on the business's behalf.

Never store API keys in this repo. Use `.env` (gitignored) or n8n credentials.

## 7. Marketing plan (MVP)

- **Entry popup:** 10% off first order for an email signup (Resend audience).
- **Discount clubs:** Blue Light Card, NHS/health services discounts, and similar exclusive clubs, at 10% off, to get featured on their sites. Check each club's eligibility rules (some want trading history or a minimum discount).
- **Referral:** send-to-a-friend code. The friend gets a discount, and the referrer gets a discount on their next order.
- **Social:** Blotato for scheduled promo images (Claude-drafted), plus Adrian posting manually with trending sounds. Humour first. Accounts aren't set up yet; reusing old dead accounts is an option.
- **DM automation:** "Comment DISCOUNT and I'll DM you a code" for 10% off (Blotato Instagram/Facebook automations).
- The best organic content is probably real customer before/after reveals (pet photo + sofa photo → portrait). Ask customers for permission at checkout.

## 8. Success metrics (to be set by Adrian)

Fill in before launch:
- 30-day target: ___ paid orders, ___ preview-to-paid conversion %.
- 90-day target: ___ revenue, ___ gross margin %, refund/re-render rate below ___ %.
- Kill or pivot criterion: if ___ by ___, stop or change approach.

## 9. US expansion (later, gated)

Only once the UK hits the section 8 targets. Then find a US print-on-demand partner with an API and a shipped/tracking webhook, and re-check pricing, sales tax, and whether the brand name works there.

## 10. Repo layout (proposed)

```
pet-portraits/
  CLAUDE.md          this file
  docs/              unit economics, supplier notes, legal drafts, decisions log
  web/               front end
  n8n/               exported workflow JSON (no credentials)
  prompts/           prompt templates per personality × style
  marketing/         post drafts, discount/referral rules
```

## 11. Decisions log

- 2026-12-12 (evening): Adrian pivoted to a native iOS app first ("Caught Paw Handed – Plan B", digital-first IAP), built in one weekend as the first of a series of one-app-per-weekend builds; success bar about £300/month. Plan, kill criteria and open decisions: docs/ios-plan-b.md. Backend kit: supabase/ + app/api/app/; iOS skeleton: ios/.
- 2026-12-12: Image prompts EDIT the customer's room photo (room first, 'use the existing furniture, only one of each'), which fixes duplicated baths and beds. The upload step asks for a close, good-quality photo of the spot so the result is a tight crop.
- 2026-12-12: Text on props is allowed only if it's legible (QC must reject garbled text). No trademarks or brand logos ever.
- 2026-12-12: Range is deadpan humour (dog acting like a person, outrageous costumes and props) in the customer's own home.
- 2026-12-12: List prices agreed (A4 £27.99, A3 £38.99, framed A4 £65.99, framed A3 £87.99), about 10% above target to absorb the 10% discount.
- 2026-12-12: Use a single image model; the preview is a down-res of the print file.
- 2026-12-12: MVP products are A4/A3, framed or unframed, with Black/White/Wood frames.
- 2026-12-12: Project started. Papello chosen for print and fulfilment. n8n for orchestration. Resend for branded email. UK first.
