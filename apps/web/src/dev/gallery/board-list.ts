export const BOARDS = [
  "colour",
  "type",
  "spacing-shape-and-layout",
  "glass",
  "buttons",
  "inputs",
  "cards",
  "tables",
  "dialogs-and-feedback",
  "navigation",
] as const;

export type Board = (typeof BOARDS)[number];

export function isBoard(value: string): value is Board {
  return BOARDS.some((board) => board === value);
}

export const BOARD_HEIGHT: Record<Board, string> = {
  colour: "h-(--doc-height-colour)",
  type: "h-(--doc-height-type)",
  "spacing-shape-and-layout": "h-(--doc-height-spacing-shape-and-layout)",
  glass: "h-(--doc-height-glass)",
  buttons: "h-(--doc-height-buttons)",
  inputs: "h-(--doc-height-inputs)",
  cards: "h-(--doc-height-cards)",
  tables: "h-(--doc-height-tables)",
  "dialogs-and-feedback": "h-(--doc-height-dialogs-and-feedback)",
  navigation: "h-(--doc-height-navigation)",
};
// The ten foundation boards the gallery redraws (05 §14), with each board's height from the gallery tokens.
