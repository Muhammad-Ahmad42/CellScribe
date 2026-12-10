import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import boundaries from "eslint-plugin-boundaries";

import { SOURCE_FILES } from "./restrictions.mjs";

const WEB_ROOT = join(import.meta.dirname, "..");

function repositoryRoot(from) {
  for (let dir = from; dirname(dir) !== dir; dir = dirname(dir)) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
  }
  return from;
}

const ROOT = repositoryRoot(WEB_ROOT);
const web = (path) =>
  join(relative(ROOT, WEB_ROOT), path).replaceAll("\\", "/");
const anchored = (type, pattern, more = {}) => ({
  type,
  pattern,
  partialMatch: false,
  ...more,
});

const elements = [
  anchored("api", web("src/app/api")),
  anchored("app", web("src/app")),
  anchored("feature", web("src/features/*"), { capture: ["feature"] }),
  anchored("components", web("src/components")),
  anchored("lib-http", web("src/lib/http")),
  anchored("lib", web("src/lib")),
  anchored("config", web("src/config")),
  anchored("dev", web("src/dev")),
  anchored("styles", web("src/styles")),
  anchored("messages", web("messages")),
  anchored("workspace", "packages/tokens/generated"),
  anchored("contracts", "packages/contracts/generated"),
  anchored("root", web("src")),
];

const KIT = ["components", "config", "lib", "styles", "workspace"];

const policies = [
  {
    from: { element: { type: "api" } },
    allow: { to: { element: { type: ["config", "lib"] } } },
  },
  {
    from: { element: { type: "app" } },
    allow: { to: { element: { type: ["app", "dev", "messages", ...KIT] } } },
  },
  {
    from: { element: { type: "app" } },
    allow: {
      to: { element: { type: "feature", fileInternalPath: "index.ts" } },
    },
  },
  {
    from: { element: { type: "feature" } },
    allow: {
      to: {
        element: {
          type: "feature",
          captured: { feature: "{{ from.element.captured.feature }}" },
        },
      },
    },
  },
  {
    from: { element: { type: "feature" } },
    allow: { to: { element: { type: [...KIT, "contracts"] } } },
  },
  {
    from: { element: { type: "feature" }, file: { categories: "http" } },
    allow: { to: { element: { type: "lib-http" } } },
  },
  {
    from: { element: { type: "components" } },
    allow: { to: { element: { type: KIT } } },
  },
  {
    from: { element: { type: ["lib", "lib-http"] } },
    allow: {
      to: {
        element: {
          type: ["lib", "config", "styles", "workspace", "contracts"],
        },
      },
    },
  },
  {
    from: { element: { type: "styles" } },
    allow: { to: { element: { type: ["styles", "workspace"] } } },
  },
  {
    from: { element: { type: "lib-http" } },
    allow: { to: { element: { type: "lib-http" } } },
  },
  {
    from: { element: { type: "lib" }, file: { categories: "http" } },
    allow: { to: { element: { type: "lib-http" } } },
  },
  {
    from: { element: { type: "config" } },
    allow: { to: { element: { type: ["config", "contracts"] } } },
  },
  {
    from: { element: { type: "root" } },
    allow: { to: { element: { type: ["config", "lib"] } } },
  },
  {
    from: { element: { type: "dev" } },
    allow: {
      to: { element: { type: ["dev", "feature", "contracts", ...KIT] } },
    },
  },
];

export const boundariesConfig = {
  files: [SOURCE_FILES],
  plugins: { boundaries },
  settings: {
    "boundaries/root-path": ROOT,
    "boundaries/elements": elements,
    "boundaries/files": [
      { pattern: "**/*.http.{ts,mts}", category: "http" },
      { pattern: "**/*.http.test.{ts,tsx}", category: "http" },
    ],
    "boundaries/legacy-templates": false,
    "import/resolver": {
      typescript: {
        alwaysTryTypes: true,
        project: join(import.meta.dirname, "..", "tsconfig.json"),
      },
    },
  },
  rules: {
    "boundaries/dependencies": ["error", { default: "disallow", policies }],
    "boundaries/no-unknown-dependencies": "error",
  },
};
// Import boundaries of 06 §2.3 and rules L1, L4 and L5 of 06d: who may import whom inside src/, contract types included.
