export type SceneId = "spa_day" | "lie_in" | "sofa_tyrant" | "dinner_party";

export interface Scene {
  id: SceneId;
  title: string;
  room: string;          // what to photograph
  photoTip: string;      // shown to the tester
  furniture: string;     // the existing object the dog uses
  action: string;        // the gag, with legs/paws hidden
}

// Leg rule (12 Dec): every fault Adrian caught was legs or paws, so each scene hides them.
// Costume and props go on the head and body only, never on or near the paws.
export const SCENES: Scene[] = [
  {
    id: "spa_day",
    title: "Spa Day",
    room: "your bathroom",
    photoTip: "Stand 1–2 m from the bath so the bath fills most of the photo. Lights on.",
    furniture: "the bath that is already in the photo",
    action:
      "Fill that existing bath with thick white bubbles and put the dog lounging in it, bubbles up to its chest so no paws or legs are visible. It wears a pink polka-dot shower cap and a green face mask on its muzzle with one cucumber slice over one eye. A glass of prosecco and a rubber duck sit on the bath rim.",
  },
  {
    id: "lie_in",
    title: "The Lie-In",
    room: "your bedroom",
    photoTip: "Stand at the foot of the bed, 1–2 m back, so the bed fills the photo. Lights on.",
    furniture: "the bed that is already in the photo",
    action:
      "Put the dog tucked UNDER that existing duvet (the same duvet, not a new one) with only its head and shoulders showing above the duvet edge, head on the pillows, wearing a long floppy nightcap and a sleep mask pushed up on its forehead. A breakfast tray with a full English breakfast and orange juice sits on the duvet in front of it. No paws or legs visible.",
  },
  {
    id: "sofa_tyrant",
    title: "The Sofa Tyrant",
    room: "your living room",
    photoTip: "Stand 1–2 m in front of the sofa so the sofa fills the photo. Lights on.",
    furniture: "the sofa that is already in the photo",
    action:
      "Put the dog sprawled across that existing sofa, wrapped in a leopard-print fleece blanket that covers its whole body and all four legs so no paws are visible, wearing a gold paper crown. A big bowl of popcorn sits on the cushion beside it and a TV remote lies on the cushion (not held).",
  },
  {
    id: "dinner_party",
    title: "The Dinner Party",
    room: "your dining table",
    photoTip: "Stand across the table from one chair, 1–2 m back, so the table and chair fill the photo.",
    furniture: "the dining table and one of its chairs that are already in the photo",
    action:
      "Put the dog sitting upright on that existing chair at that existing table like a dinner guest, its body hidden below the table edge so no legs or paws are visible, wearing a black bow tie and a white napkin tucked into its collar. A full Sunday roast on a plate sits on the table in front of it, with a lit candle.",
  },
];

export const sceneById = (id: string) => SCENES.find((s) => s.id === id);

export const BASE_RULES = `EDIT the photo in IMAGE A (a room in the customer's home). Keep the room exactly as it is: same camera angle, same walls, fixtures and furniture. Do not add, move or duplicate any furniture. There must be only ONE of every piece of furniture that is in the original photo.
The dog must be EXACTLY the dog in IMAGE B: identical coat colours, length, markings, ear shape and face, instantly recognisable to its owner, at a realistic size for the furniture.
Outrageous deadpan humour: the dog looks completely serious, straight at the camera. The dog holds nothing in its paws. Exactly one dog. Any visible legs must be natural, with the correct number of paws, resting on top of surfaces and never passing through objects.
Realistic photograph, portrait orientation, natural lighting matching the room. No borders or frames inside the image, no people, no brand logos or trademarks, no text or writing of any kind anywhere in the image.`;
