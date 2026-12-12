# MVP price list (draft): A4 and A3, framed or unframed

Papello costs were taken from papello.com product pages on 12 Dec 2026. They are shown ex-VAT on the site.

## Agreed list prices (12 Dec 2026)

The list prices sit about 10% above the target price, on the assumption that almost everyone uses a 10% discount code. The "with 10% off" column is what we expect to actually bank.

| Product | Papello cost (ex VAT) | List price | Profit at list | Customer pays with 10% off | Profit with 10% off |
|---|---|---|---|---|---|
| Digital artwork | none | **£16.99** | | £15.29 | |
| A4 print | £4.50 | **£27.99** | £17.37 (62%) | £25.19 | £14.61 (58%) |
| A3 print | £6.50 | **£38.99** | £25.80 (66%) | £35.09 | £21.96 (63%) |
| Framed A4 | £22.00 | **£65.99** | £33.80 (51%) | £59.39 | £27.30 (46%) |
| Framed A3 | £32.00 | **£87.99** | £43.47 (49%) | £79.19 | £34.80 (44%) |
| Additional pet | none | **+£9.99** | | | |

Rule: **one discount code per order.** Stacking two 10% codes would push framed margins below 40%.
Legal note: never show a "was £87.99" price unless that price is genuinely charged (UK DMCC Act / CMA pricing rules). The list price simply *is* the price, and the code is a real discount from it.

## Original recommendation (superseded)

| Product | Papello product | Papello cost (ex VAT) | Suggested price | Profit | Margin | Margin with 10% off |
|---|---|---|---|---|---|---|
| A4 print | Enhanced Archival Matte 230gsm (SKU PP-EAM-A4) | £4.50 | **£24.99** | £14.41 | 58% | 53% |
| A3 print | Enhanced Archival Matte 230gsm | £6.50 | **£34.99** | £21.86 | 62% | 58% |
| Framed A4 | Classic Frame, no mount, Enhanced Archival Matte | £22.00 | **£59.99** | £27.89 | 46% | 41% |
| Framed A3 | Classic Frame, no mount, Enhanced Archival Matte | £32.00 | **£79.99** | £35.59 | 44% | 38% |

**Frame options**, all the same price: **Black, White, Wood**. Papello also offers Brown, and Dark Wood on some sizes. These are left out to keep the choice simple.
Photo Satin 260gsm is the same price as Enhanced Archival Matte if you'd rather have a satin finish. Matte suits the fine art and illustrated styles best.

## Why your original framed A3 price doesn't work

At £59.99, a framed A3 makes £15.89 (26%). With a 10% discount it makes £9.98 (18%). One reprint wipes out the profit on about four orders.

| Option | Profit | Margin | With 10% off |
|---|---|---|---|
| Framed A3 at £59.99 | £15.89 | 26% | 18% |
| Framed A3 at £74.99 | £30.66 | 41% | 34% |
| Framed A3 at £79.99 | £35.59 | 44% | 38% |
| Framed A4 at £49.99 | £18.04 | 36% | 29% |

Framed products won't reach the 50% target in CLAUDE.md at any sane price, but they make the most money per order. Either accept about 45% on framed products, or lower the target for framed lines.

## Assumptions (check these)

- **Shipping:** £3.42 (Royal Mail Tracked 48, economy). That's the website figure for UK delivery, and it showed the same for framed and unframed, which looks low for frames. **Confirm with `POST /v1/quote` once the account exists.**
- **VAT:** I assumed you're *not* VAT registered, so Papello's 20% VAT is a cost to you. If you register, your costs fall but you have to charge VAT on sales.
- **Stripe:** 1.5% + 20p (UK standard cards). International and premium cards cost more.
- **Images:** £0.50 per order, covering previews, the final render and the upscale. This is a placeholder until step 1 testing gives a real figure.
- **Not included:** reprints and refunds, marketing, Papello Plus discounts, and the extra-pet add-on. The +£8.99 extra pet costs nothing to print, so it's almost pure margin. The real cost is in generation.
- Digital download (£14.99) isn't priced here because there's no print cost. It's about 95% margin, apart from Stripe fees and image generation.
