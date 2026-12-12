# Pet & Place (working title)

AI-generated, print-on-demand portraits of a customer's dog acting like a person **in the customer's own home**.
The business spec is in [CLAUDE.md](CLAUDE.md); pricing, upload rules and test results are in [docs/](docs/).

This repo currently holds the **family tester app** (Next.js on Vercel):

1. Tester enters the test code, picks a scene (Spa Day, Lie-In, Sofa Tyrant, Dinner Party), uploads a dog photo and a room photo.
2. `POST /api/plan`: Claude Opus looks at both photos and writes a photo-specific prompt (room layout, which existing furniture to use, detailed dog description, legs hidden). Photos and prompt are stored in Vercel Blob under `sessions/<id>/`.
3. `POST /api/generate` x2: Gemini (Nano Banana 2, 2K) edits the room photo. Output stored as `v1.jpg`, `v2.jpg`.
4. `POST /api/review` x2 (background): Claude Opus QC with the original room, full image and 4 close-up crops. Verdict stored, **not shown to the tester**, so human scores stay independent and we can measure QC agreement.
5. Tester scores each image (likeness, funny, room, faults, would hang, would pay). `POST /api/feedback`.
6. `/results?code=ADMIN_CODE`: every session, image, QC verdict and human score, plus agreement stats.

## Running it

Environment variables (see `.env.example`): `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `BLOB_READ_WRITE_TOKEN` (set by linking a Vercel Blob store), `TESTER_CODE`, `ADMIN_CODE`, `MAX_IMAGES` (spend guard, default 80).

```
npm install
npm run dev
```

Costs per tester run (2 images): about £0.20 Gemini + about £0.25 Anthropic.
Never commit `.env`. Keys live in Vercel project settings or the local `.env`.
