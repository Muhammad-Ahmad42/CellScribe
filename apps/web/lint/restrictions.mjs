import { BANS } from "./bans.mjs";

export const SOURCE_FILES = "src/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}";
const REACT_FILES = "src/**/*.{js,jsx,mjs,ts,tsx,mts,cts}";
const TESTS = "src/**/*.test.{ts,tsx}";
const MOCKS = [
  "src/features/*/mocks/**",
  "src/lib/*/mocks/**",
  "src/lib/mock/**",
  "src/{features,lib}/**/*.mock.ts",
  "src/{features,lib}/**/*.fixtures.ts",
  "src/features/*/services/index.ts",
  "src/lib/*/services/index.ts",
];

const GROUPS = [
  [["src/lib/http/**"], ["axios", "http"]],
  [["src/lib/zod/**"], ["zod"]],
  [["src/**/*.http.{ts,mts}", "src/**/*.http.test.{ts,tsx}"], ["http"]],
  [MOCKS, ["mock", "role"]],
  [[TESTS], ["mock", "role", "globalAlias", "relativeMock"]],
  [["src/app/dev-loader.tsx", "src/app/(dev)/**"], ["dev"]],
  [["src/lib/theme/**"], ["localStorage"]],
  [["src/lib/drafts/**"], ["sessionStorage"]],
  [
    ["src/dev/**"],
    ["sessionStorage", "mock", "dev", "role", "store", "relativeMock"],
  ],
  [["src/lib/realtime/**", "src/lib/errors/**"], ["network"]],
  [["src/app/api/**/route.ts"], ["network", "authorization"]],
  [["src/components/ui/safe-email-body.tsx"], ["srcDoc"]],
  [["src/components/data-viz/**"], ["style"]],
];

function collect(kind, allowed) {
  return Object.entries(BANS)
    .filter(([key]) => !allowed.includes(key))
    .flatMap(([, ban]) => ban[kind] ?? []);
}

export function restrictionRules(allowed = []) {
  return {
    "no-restricted-imports": [
      "error",
      { patterns: collect("imports", allowed) },
    ],
    "no-restricted-globals": ["error", ...collect("globals", allowed)],
    "no-restricted-syntax": ["error", ...collect("syntax", allowed)],
  };
}

function combinations(items, size, start = 0) {
  if (size === 0) return [[]];
  return items
    .slice(start)
    .flatMap((item, index) =>
      combinations(items, size - 1, start + index + 1).map((rest) => [
        item,
        ...rest,
      ]),
    );
}

function lift(groups) {
  const files = groups.reduce(
    (paths, [globs]) =>
      paths.flatMap((path) => globs.map((glob) => [...path, glob])),
    [[]],
  );
  const allowed = [...new Set(groups.flatMap(([, keys]) => keys))];
  return { files, rules: restrictionRules(allowed) };
}

export const restrictionConfigs = [
  { files: [SOURCE_FILES], rules: restrictionRules() },
  {
    files: [REACT_FILES],
    rules: {
      "react/no-danger": "error",
      "react/jsx-no-literals": [
        "error",
        { noStrings: true, ignoreProps: true },
      ],
    },
  },
  { files: [TESTS], rules: { "react/jsx-no-literals": "off" } },
  ...[1, 2, 3].flatMap((size) => combinations(GROUPS, size).map(lift)),
  {
    files: ["src/app/api/**"],
    ignores: ["src/app/api/**/route.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message: "app/api holds route handlers only (06 §3).",
        },
      ],
    },
  },
];
// The 06d bans as ESLint core rules; a file in several exception groups gets the union of their lifts.
