// Builds the generation prompt from Adrian's "Paw & Place" master template (prompts/baroque-master.txt)
// and one preset row. Placeholders: [PET NAME] [SELECTED PERSONALITY] [SCENE DESCRIPTION] [ARTWORK TITLE] [SCENE BULLETS].
import { BAROQUE_MASTER } from "./baroque-master";
const template = () => BAROQUE_MASTER;

export interface PresetPrompt { title: string; concept: string; caption: string | null; scene: string }

export function buildPrompt(p: PresetPrompt, petName: string | null) {
  const name = petName?.trim();
  let t = template()
    .replaceAll("[SELECTED PERSONALITY]", p.title)
    .replaceAll("[SCENE DESCRIPTION]", p.concept)
    .replaceAll("[ARTWORK TITLE]", p.caption ?? p.title)
    .replaceAll("[SCENE BULLETS]", p.scene);
  if (name) {
    t = t.replaceAll("[PET NAME]", name);
  } else {
    // No name given: the plaque shows the title only.
    t = t.replace("* Pet's name: [PET NAME]\n", "").replace("[PET NAME]\n", "").replaceAll("[PET NAME]", "the pet");
  }
  return t + "\n\nSpell every word on the plaque exactly as given. No other text, letters, logos or signatures anywhere in the painting. No picture frame or border around the painting itself.";
}
