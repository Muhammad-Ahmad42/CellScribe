import { slugify } from "./boards.mjs";

const THEME_SETTINGS = ["background", "theme"];

const CLICK_STATES = {
  "e7-approvals": [
    { name: "waiting-for-others", click: { selector: ".cs-tab", text: "Waiting for others" } },
    { name: "decided-today", click: { selector: ".cs-tab", text: "Decided today" } },
    { name: "reject-dialog", click: { selector: "button", text: /^\s*Reject\s*$/ } },
  ],
  "f5-reply-review": [{ name: "reject-dialog", click: { selector: "button", text: /^\s*Reject\s*$/ } }],
};

export const THEMES = [
  { name: "midnight", background: "Image", theme: "dark" },
  { name: "daylight", background: "White", theme: "light" },
];

export function themeProps(board, theme) {
  const props = {};
  for (const key of THEME_SETTINGS) {
    if (board.settings[key]) props[key] = theme[key];
  }
  return props;
}

function settingStates(board) {
  const states = [];
  for (const [key, setting] of Object.entries(board.settings)) {
    if (THEME_SETTINGS.includes(key)) continue;
    for (const option of setting.options.filter((value) => value !== setting.default)) {
      states.push({ name: slugify(option), props: { [key]: option } });
    }
  }
  return states;
}

export function boardStates(board) {
  return [{ name: null }, ...settingStates(board), ...(CLICK_STATES[board.slug] ?? [])];
}

export function shotName(board, theme, state) {
  return [board.slug, theme.name, state.name].filter(Boolean).join("--");
}

export function variantName(board, state) {
  return [board.slug, state.name].filter(Boolean).join("--");
}

export function listShots(boards) {
  const shots = [];
  for (const board of boards) {
    for (const state of boardStates(board)) {
      for (const theme of THEMES) shots.push({ board, theme, state });
    }
  }
  return shots;
}
// Lists every screenshot to take: each board in both themes, plus each prototype state.
