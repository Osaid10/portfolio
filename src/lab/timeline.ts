// Every scroll position on the page, in screens. The renderer, the text and the menu all read from here.
export const AT = { chat: 0, about: 1, work: 2, services: 3, years: 4, bench: 7, contact: 8 } as const;
export const YEAR_STEP = 0.5; // the timeline holds five moments, half a screen apart
export const STOPS = [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 7, 8];
export const HOLD = 0.3; // how far you can drift past a stop before it carries you on
export const SWAP = 0.64; // between two stops, where the picture changes behind the rain

export type Scene = keyof typeof AT | 'between';
export function sceneAt(u: number): Scene {
  if (u < 0.4) return 'chat';
  if (u > 0.78 && u < 1.42) return 'about';
  if (u > 1.74 && u < 2.42) return 'work';
  if (u > 2.76 && u < 3.42) return 'services';
  if (u > 3.72 && u < 6.4) return 'years';
  if (u > 6.78 && u < 7.42) return 'bench';
  if (u > 7.6) return 'contact';
  return 'between';
}
