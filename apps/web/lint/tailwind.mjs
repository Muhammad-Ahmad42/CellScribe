import { join } from "node:path";

import betterTailwind from "eslint-plugin-better-tailwindcss";

const BOARD_COLOURS = "ink|sage|forest|deep-moss|jade|mint-glass";
const VARIANTS = '^([a-zA-Z0-9:/_\\[\\]=~"-]*:)?';

const restrict = [
  {
    pattern: `${VARIANTS}[a-z]+-(${BOARD_COLOURS})(\\/.*)?$`,
    message: "Board colours serve the gallery only (05 §2.1).",
  },
  {
    pattern: `${VARIANTS}(duration|delay|z|opacity|scale|border|outline|ring|stroke|divide)-[1-9][0-9.]*$`,
    message:
      "Bare numbers bypass the tokens; use the token form, such as duration-(--dur-fast) (05 §2.2).",
  },
  {
    pattern: `${VARIANTS}shadow-(?!\\(--|none$)[a-z].*$`,
    message:
      "Shadows switch with the theme only as shadow-(--shadow-…) (ADR 0012).",
  },
];

const tailwindConfig = {
  files: ["src/**/*.{ts,tsx}"],
  plugins: { "better-tailwindcss": betterTailwind },
  settings: {
    "better-tailwindcss": {
      cwd: join(import.meta.dirname, ".."),
      entryPoint: join(
        import.meta.dirname,
        "..",
        "src",
        "styles",
        "globals.css",
      ),
    },
  },
  rules: {
    ...betterTailwind.configs["recommended-error"].rules,
    "better-tailwindcss/enforce-consistent-line-wrapping": "off",
    "better-tailwindcss/enforce-canonical-classes": "off",
    "better-tailwindcss/no-restricted-classes": ["error", { restrict }],
  },
};
const galleryConfig = {
  files: ["src/dev/gallery/**/*.{ts,tsx}"],
  rules: {
    "better-tailwindcss/no-restricted-classes": [
      "error",
      { restrict: restrict.slice(1) },
    ],
  },
};

export const tailwindConfigs = [tailwindConfig, galleryConfig];
// Rule L16 of 06d: class order, unknown and conflicting classes, and refused classes; the gallery may use the board colours.
