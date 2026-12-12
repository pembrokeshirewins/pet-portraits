-- Caught Paw Handed: app config + the six personalities.
-- Scene rules learned in tests run 4-10 (12 Dec 2026):
--   * the pet HOLDS NOTHING (holding props caused most extra-limb faults)
--   * costume on head/body only, never on legs or paws (slippers mangled legs, run 8)
--   * legs/paws hidden by furniture, blankets, bubbles or the table edge wherever possible
--   * use the EXISTING furniture in the photo, only one of each (fixed duplicate beds/baths, run 7)
--   * no text, no logos, no borders anywhere (captions are added by the app, not the model)
-- Tested = a close version produced passable images in runs 5-8. Untested = new for this brief, test before launch.

insert into public.apps (id, name, config) values (
  'caught_paw_handed', 'Caught Paw Handed',
  '{"free_previews": 1,
    "products": {"cph.unlock.1": 1, "cph.unlock.3": 3, "cph.unlock.6": 6},
    "support_email": "TBC",
    "brand_tag": "@caughtpawhanded"}'
);

insert into public.presets (app_id, slug, title, joke, photo_tip, furniture, scene, caption, sort) values
('caught_paw_handed', 'professional_beggar', 'The Professional Beggar',
 'Has never been fed. Ever. (Was fed 4 minutes ago.)',
 'Your dining table: stand across the table from one chair, 1–2 m back, so the table and chair fill the photo. Lights on.',
 'the dining table and one of its chairs that are already in the photo',
 -- Tested (run 6 Beggar + run 8 Dinner Party, both "excellent")
 'Put the pet sitting upright on that existing chair at that existing table like a dinner guest, its body hidden below the table edge so no legs or paws are visible. It wears a black bow tie and a white napkin tucked into its collar. In front of it sits a large silver cloche, lifted to reveal a completely empty, spotless plate, with a knife and fork laid neatly either side and a lit candle. The pet gazes into the camera with enormous, wounded, pleading eyes.',
 'Will sit for ham.', 1),

('caught_paw_handed', 'sofa_tyrant', 'The Sofa Tyrant',
 'You may sit on the floor.',
 'Your sofa: stand 1–2 m in front of it so the sofa fills the photo. Lights on.',
 'the sofa that is already in the photo',
 -- Tested (run 6 + family tester app)
 'Put the pet sprawled across the full length of that existing sofa, wrapped in a plush leopard-print fleece blanket that covers its whole body and all four legs so no paws are visible. It wears a gold paper crown, slightly tilted. A big bowl of popcorn sits on the cushion beside it and a plain black TV remote lies on the cushion (not held). The owner''s cushions are stacked on the floor in front of the sofa, evicted.',
 'This seat is taken. Forever.', 2),

('caught_paw_handed', 'treat_inspector', 'The Treat Inspector',
 'Inspection failed: insufficient biscuits.',
 'Your kitchen: stand 1–2 m from the counter or treat cupboard so it fills the photo. Lights on.',
 'the kitchen counter that is already in the photo',
 -- Untested. Brief had a clipboard (holding + text): removed.
 'Put the pet sitting upright on the floor directly in front of that existing kitchen counter, seen from the chest up with the counter edge and cupboard doors hiding its legs, so no paws are visible. It wears a plain bright-yellow hi-vis vest with silver reflective stripes and no writing, a white hard hat, and small round reading glasses perched on its nose. On the counter beside its head sit an open, completely empty glass treat jar with its lid off and a single biscuit crumb. The pet stares into the camera with grave professional disappointment.',
 'Inspection failed: insufficient biscuits.', 3),

('caught_paw_handed', 'escape_artist', 'The Escape Artist',
 'Day 3. They still suspect nothing.',
 'Your back door or garden gate: stand 1–2 m back so the door or gate fills the photo. Lights on or daylight.',
 'the door or gate that is already in the photo',
 -- Untested. Brief had the pet halfway out a window / under a fence (body through objects = our worst fault): removed.
 'Put the pet sitting upright right in front of that existing door or gate, facing the camera, with its legs tucked under it and hidden behind a small bulging knapsack on the ground in front of it, so no paws are visible. It wears aviator goggles pushed up on its forehead and a black-and-white striped jumper. Beside it lies a neat coil of knotted bedsheets tied into a rope, and a single dog biscuit for the road. The pet looks into the camera with total calm, as if nothing at all is happening.',
 'Day 3. They still suspect nothing.', 4),

('caught_paw_handed', 'attention_seeker', 'The Attention Seeker',
 'You were busy. I fixed that.',
 'Your desk or the table where the laptop lives: stand 1–2 m back so the desk fills the photo. Lights on.',
 'the desk or table that is already in the photo',
 -- Untested. Lying on a laptop risks legs on keys: sphinx pose with paws tucked.
 'Put the pet lying flat across that existing desk or table in a sphinx pose with its front paws tucked completely under its chest and its back legs hidden behind its body, so no paws are visible. Its chin rests squarely on top of a closed plain silver laptop with no logo. It wears a pink feather boa around its neck and a small sparkly tiara, and a single spotlight beam falls on it from above. Papers are scattered on the floor around the desk. The pet looks into the camera with smug, unbothered satisfaction.',
 'You were busy. I fixed that.', 5),

('caught_paw_handed', 'innocent_criminal', 'The World''s Most Innocent Criminal',
 'Exhibit A: I have never seen this cushion.',
 'Your sofa or living room: stand 1–2 m back so the sofa or rug fills the photo. Lights on.',
 'the sofa or rug that is already in the photo',
 -- Tested (run 6 "excellent")
 'Put the pet sitting upright and perfectly still on that existing sofa (or rug), front legs straight and together, paws resting flat on the cushion, surrounded by a snowstorm of white stuffing from one destroyed cushion. A wisp of stuffing is stuck to its nose. It wears a black-and-white striped burglar jumper and a black eye mask, and a glowing golden halo floats just above its head. The pet looks into the camera with wide, saintly, innocent eyes.',
 'Exhibit A: I have never seen this cushion.', 6);
