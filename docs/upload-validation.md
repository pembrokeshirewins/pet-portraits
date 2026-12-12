# Upload validation and error messages (draft v1)

Goal: catch bad photos **before** we spend money on a generation, and tell the customer exactly how to fix the problem, in our voice.

Checks run in two layers:
1. **In the browser (free, instant):** file type, file size, resolution, aspect ratio.
2. **In n8n, with a cheap vision model (about 1p or less per check):** pet count, species, visibility, blur, screenshots, people, room type. The model returns JSON (schema below). n8n maps it to a message code. We only generate once both photos pass.

Severity: **BLOCK** = must re-upload. **WARN** = can continue, but we explain the risk ("Use it anyway" button).

## Layer 1: browser checks

| Code | Rule | Severity | Customer message |
|---|---|---|---|
| FILE_TYPE | Accept JPG, PNG, HEIC/HEIF, WebP. Reject RAW (DNG, CR2, NEF), GIF, video. | BLOCK | "We can't read that file type. Please upload a JPG, PNG or HEIC (a normal phone photo works perfectly)." |
| FILE_SIZE | Max 25 MB. | BLOCK | "That photo's a bit of a chonk (over 25 MB). Try a normal phone photo rather than a RAW or edited export." |
| LOW_RES | Shortest side under 1000 px. | BLOCK | "This photo's too small for us to capture every whisker. Please upload the original from your camera roll, not one saved from WhatsApp or social media." |
| LOW_RES_WARN | Shortest side 1000–1500 px. | WARN | "This one's a little small. It'll work, but the original photo will give a sharper likeness." |
| PANORAMA | Place photo wider than 2:1. | WARN | "Panoramas can distort the room. A normal photo of the spot works best." |

HEIC must be supported: it's the iPhone default, and 4 of the 22 samples are HEIC. Convert to JPG on upload.

## Layer 2: vision checks (pet photo)

| Code | Rule | Severity | Customer message |
|---|---|---|---|
| NO_PET | No animal detected. | BLOCK | "We can't spot a pet in this photo. Please upload a clear photo of your pet, ideally on their own." |
| MULTI_PET | More than 1 animal detected. | BLOCK | "We spotted {n} pets in this photo! To get each one looking just right, we need **one photo per pet**. Upload your favourite here, then add the others with **Add another pet (+£9.99)**." |
| MULTI_PET_EDGE | 1 clear main pet plus a partial or background animal. | WARN | "We think the star is the {description} in the middle. Is that right?" [Yes, that's them] [No, I'll upload another] |
| PET_TOO_SMALL | Pet takes up less than 10% of the frame. | BLOCK | "Your pet's a bit far away for us to get the details right. Please use a closer photo where they fill more of the frame." |
| PET_CROPPED | Head or most of the body is cut off by the frame or hidden. | WARN | "We can only see part of {name}. A photo showing their whole body helps us get the pose and markings right." |
| BLURRY | Motion blur or out of focus on the pet. | BLOCK | "This one's a bit blurry, which is classic zoomies. Please pick a sharper photo." |
| SCREENSHOT | Phone UI, borders or overlays detected. | BLOCK | "This looks like a screenshot. Please upload the original photo from your camera roll." |
| FILTERED | Heavy filter, sticker, text or cartoon effect. | BLOCK | "We need the real {name}, without filters or stickers, so the artwork looks like them." |
| HUMAN_PRESENT | A person is visible alongside the pet. | WARN | "We'll leave the humans out. This portrait is all about {name}." |
| CLOTHING | The pet is wearing a coat or costume. | WARN | "Love the outfit! Heads up: it may appear in the artwork. Use a photo without it if you'd rather it didn't." |
| UNSUPPORTED_SPECIES | Not a dog or cat (MVP). | BLOCK | "We're starting with cats and dogs, but we'd love to hear about your {species}! Leave your email and we'll tell you when we're ready." (A free demand signal.) |

## Layer 2: vision checks (place photo)

Upload screen guidance (decided 12 Dec): "Take a close, sharp photo of the spot, about 1–2 m away, with the lights on." Generation keeps the room exactly as shot, so the customer's framing is the print's framing.

| Code | Rule | Severity | Customer message |
|---|---|---|---|
| NOT_A_PLACE | No room, garden or recognisable spot. | BLOCK | "We need a photo of the spot where {name} spends their time, like the sofa, kitchen or garden." |
| PEOPLE_IN_PLACE | A person is visible. | WARN | "We'll leave the people out of the scene, but a photo of the empty spot works best." |
| TOO_DARK | Underexposed. | WARN | "It's a bit dark in there. Daylight or the lights on will give a much better result." |
| PERSONALITY_MISMATCH | Room type doesn't suit the chosen personality (see map below). | WARN | "The Escape Artist works best with your garden. Want to swap photos, or let {name} escape from the {room} instead?" |
| TOO_WIDE | The spot (sofa, bed, bath) fills less than about a third of the frame. | WARN | "Can you get a bit closer? Stand about 1–2 m from the {spot} so it fills most of the photo. That's what makes the finished print look great." |
| SENSITIVE_DETAIL | Visible house number, post, documents, screens or family photos. | WARN (internal) | No message. Auto-blur or tell the model to leave them out. Privacy matters: these are interiors of people's homes. |

### Personality to place map

| Personality | Best place | Also OK |
|---|---|---|
| Professional Beggar | Dining/kitchen | Living room |
| Sofa Tyrant | Sofa/living room | Bed |
| Treat Inspector | Kitchen | Any room with cupboards |
| Escape Artist | Garden | Hallway/front door |
| Attention Seeker | Living room | Any |
| Innocent Criminal | Any | |

Flow tip: ask for the personality **before** the place photo, so we can say "Upload a photo of your kitchen". Mismatches drop and the customer knows what to shoot. This changes the current order (photos come before personality), and I'd recommend making the change.

## Vision model output schema (n8n)

```json
{
  "pet": {"count": 3, "species": ["dog","dog","dog"], "main_subject_share": 0.04,
          "cropped": false, "blurry": false, "screenshot": false, "filtered": false,
          "humans": false, "clothing": false, "description": "black and tan shepherd"},
  "place": {"is_place": true, "room_type": "living_room", "people": false,
            "dark": false, "sensitive": ["family photos"]}
}
```

## Expected results for the sample set (test fixtures)

Pets (`sample images/upload samples/pets`):

| File | Expect | Why |
|---|---|---|
| IMG_0038.DNG | **BLOCK FILE_TYPE** (also FILE_SIZE, 19 MB) | RAW file |
| IMG_0042.heic | WARN CLOTHING | Dog in a coat, indoors. Must convert from HEIC. |
| IMG_0107 / IMG_0110 | PASS | Ideal: full body, sharp, single dog |
| IMG_0408.heic | PASS | |
| IMG_0428.heic | PASS | Lying down, close |
| IMG_0442.heic | PASS | |
| IMG_0550 / IMG_0551 | PASS | |
| IMG_1253 | PASS | |
| **IMG_1514** | **BLOCK MULTI_PET (3)**, plus LOW_RES (480×640) and PET_TOO_SMALL | The deliberate 3-dog test. Layer 1 catches it first on resolution. |
| IMG_1521 | PASS (borderline PET_TOO_SMALL) | Dog fairly small in frame |
| IMG_1674 | WARN PET_CROPPED | Head and shoulders only, ear cut off |
| IMG_2404 | WARN MULTI_PET_EDGE | Main subject is the orange dog; a second dog is at the edge |
| IMG_2670 | PASS | |
| IMG_3318 | WARN PET_CROPPED (minor) | Body hidden by the stairs |
| IMG_4078.PNG | **BLOCK SCREENSHOT** | Phone photo-viewer UI visible |

Places (`.../places`):

| File | Expect | Why |
|---|---|---|
| IMG_0120 / IMG_0121 | PASS (sofa, living room) | Ideal for Sofa Tyrant / Attention Seeker |
| IMG_0122 | PASS bedroom, WARN TOO_DARK (mild) | Mismatch with most personalities |
| IMG_0123 | PASS but PERSONALITY_MISMATCH for most | Bathroom. Funny for Innocent Criminal (toilet roll evidence?) |
| IMG_1622 | WARN PANORAMA | Ultra-wide 4968×2080 |
| (none) | Missing test: kitchen, garden, a room with people, a photo with a house number | Need these to test the remaining codes |

Coverage: 17 pet samples hit 7 of 11 pet codes. Still untested: NO_PET, BLURRY, FILTERED, UNSUPPORTED_SPECIES (a cat photo would also help).
