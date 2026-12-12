-- 12 Dec 2026 (run 13): switch to GPT Image 2.5 with Adrian's Baroque "Paw & Place" master prompt
-- (prompts/baroque-master.txt). Each preset now fills: [SCENE DESCRIPTION] = concept,
-- [ARTWORK TITLE] = caption, [SCENE BULLETS] = scene. The plaque (pet name + title) is painted by the model.
alter table public.presets add column if not exists concept text not null default '';

update public.presets set
  concept = 'the pet seated at its own dining table as a pleading guest before a magnificent banquet',
  caption = 'A Humble Petition for Ham',
  photo_tip = 'Your dining table: stand across the table from one chair, 1–2 m back, so the table and chair fill the photo. Lights on.',
  scene = E'* Place the pet sitting upright on one of the actual dining chairs at the actual dining table from Image 2, like a guest at a banquet. Frame the shot close on that table so it fills the foreground; there is only ONE dining table in the painting.\n* A magnificent roast, silver candlesticks and a white napkin tucked into its collar.\n* Its own plate is completely, conspicuously empty while the feast in front of it is untouched.\n* Give the pet enormous, wounded, pleading eyes, like starving nobility.\n* Treat it as a solemn Dutch Golden Age banquet painting.'
where app_id = 'caught_paw_handed' and slug = 'professional_beggar';

update public.presets set
  concept = 'the pet as an absurdly powerful monarch enthroned on its own sofa',
  caption = 'The Sofa Tyrant',
  scene = E'* Portray the pet as an absurdly powerful monarch.\n* Place the pet regally on its actual sofa.\n* Introduce an elaborate royal crown, velvet robe, ornamental jewellery and ceremonial accessories.\n* Give the pet a commanding but amusingly innocent expression.\n* Make the sofa appear to be its rightful throne.\n* Introduce subtle royal details without obscuring the recognisable home.'
where app_id = 'caught_paw_handed' and slug = 'sofa_tyrant';

update public.presets set
  concept = 'the pet as a grave Royal Inspector of Biscuits investigating its own kitchen',
  caption = 'The Royal Inspector of Biscuits',
  scene = E'* Place the pet sitting upright in front of the actual kitchen counter or treat cupboard, cupboard door ajar.\n* It wears a magnificent official sash, a ruff collar and small round spectacles perched on its nose.\n* An open, completely empty treat jar sits beside it, with a single crumb on the counter.\n* Give the pet an expression of grave professional disappointment, as if delivering a damning verdict.\n* Treat it as a solemn portrait of a 17th-century official, without changing the kitchen.'
where app_id = 'caught_paw_handed' and slug = 'treat_inspector';

update public.presets set
  concept = 'the pet as a daring adventurer on the eve of a great escape through its own back door',
  caption = 'The Great Escape (Attempt No. 47)',
  scene = E'* Place the pet sitting heroically in front of the actual back door or garden gate.\n* A small bulging knapsack tied to a stick lies beside it, with a coil of knotted bedsheets and a rolled-up map.\n* It wears an explorer''s cape blowing dramatically and aviator goggles pushed up on its forehead.\n* Give the pet a noble, determined gaze towards the horizon, as if about to cross the Alps.\n* Treat it as a heroic Romantic-era portrait of an explorer, without changing the doorway.'
where app_id = 'caught_paw_handed' and slug = 'escape_artist';

update public.presets set
  concept = 'the pet as a celebrated diva taking centre stage in its own living room',
  caption = 'The Star of the Household',
  photo_tip = 'Your living room or sofa: stand 1–2 m back so the room fills the photo. Lights on.',
  furniture = 'the sofa, rug or armchair that is already in the photo',
  scene = E'* Place the pet centre stage in the actual living room, posed theatrically on the sofa, rug or armchair.\n* A single dramatic spotlight beam falls on it, with roses thrown at its feet and a feather boa around its neck.\n* A small jewelled tiara sits slightly askew on its head.\n* Give the pet an expression of smug, dramatic self-importance, as if mid-applause.\n* Treat it as a grand theatrical portrait of a famous opera star, without changing the room.'
where app_id = 'caught_paw_handed' and slug = 'attention_seeker';

update public.presets set
  concept = 'the pet sitting serenely amid the wreckage of a destroyed cushion, painted as a saint',
  caption = 'The Accused, Entirely Innocent',
  scene = E'* Place the pet sitting upright and dignified on its actual sofa, surrounded by a snowstorm of cushion stuffing.\n* A wisp of stuffing clings to its muzzle and the remains of the cushion lie at its feet.\n* A glowing golden halo and a beam of heavenly light fall on the pet, as in a religious painting.\n* Give the pet an expression of total, saintly innocence.\n* Treat the evidence with the gravity of a historical courtroom scene.'
where app_id = 'caught_paw_handed' and slug = 'innocent_criminal';
