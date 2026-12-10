import { GLOBALS, SYNTAX_BANS, ban } from "./syntax-bans.mjs";

const NETWORK = "fetch|EventSource|XMLHttpRequest|WebSocket";
const NETWORK_MESSAGE =
  "Network calls go through lib/http, lib/realtime or lib/errors (06d L9).";
const ALIASED = `${GLOBALS}|document|navigator`;

const imports = (message, ...group) => ({ imports: [{ group, message }] });

function storage(name, owner) {
  const message = `${name} only in ${owner} (06d L8).`;
  return {
    globals: [{ name, message }],
    syntax: [
      ban(
        message,
        `MemberExpression[property.name='${name}']`,
        `MemberExpression[property.value='${name}']`,
      ),
    ],
  };
}

const IMPORT_BANS = {
  axios: {
    ...imports("Only lib/http imports axios (06d L2).", "axios", "axios/*"),
    syntax: [
      ban(
        "Only lib/http imports axios (06d L2).",
        "ImportExpression > Literal[value=/^axios(\\/|$)/]",
        "ImportExpression > TemplateLiteral > TemplateElement[value.raw=/^axios(\\/|$)/]",
      ),
    ],
  },
  http: imports(
    "Only *.http.ts imports lib/http (06d L2).",
    "@/lib/http",
    "@/lib/http/*",
    "**/lib/http",
    "**/lib/http/*",
  ),
  mock: imports(
    "Mock code stays in mock files, fixtures, tests, service indexes and dev/ (06d L3).",
    "**/*.mock",
    "**/*.mock.*",
    "**/*.fixtures",
    "**/*.fixtures.*",
    "**/mocks",
    "**/mocks/**",
    "@/lib/mock",
    "@/lib/mock/*",
    "**/lib/mock",
    "**/lib/mock/**",
  ),
  packages: imports(
    "The web app imports only @cellscribe/tokens and @cellscribe/contracts among the workspace packages (ADR 0012, ADR 0014).",
    "@cellscribe/*",
    "!@cellscribe/tokens",
    "!@cellscribe/tokens/*",
    "!@cellscribe/contracts",
  ),
  zod: {
    imports: [
      {
        regex: "^zod(/.*)?$",
        message:
          "Import z from @/lib/zod, which runs Zod without eval under the content security policy (ADR 0014).",
      },
    ],
  },
  relativeMock: {
    imports: [
      {
        regex: "^\\.{1,2}/(.*/)?[^/]+\\.mock(\\.tsx?)?$",
        message:
          "Import a mock service through @/…, so a live build swaps it for its .http twin (06 §7).",
      },
    ],
  },
  dev: imports(
    "Only the development loader imports dev/ (06d L3).",
    "@/dev",
    "@/dev/*",
    "**/dev",
    "**/dev/*",
  ),
};

const STORE_MESSAGE =
  "Zustand stores come from factories and reach components through context; no module-level store (06d L6).";

const STORE_BANS = {
  store: {
    imports: [
      {
        group: ["zustand", "zustand/*"],
        importNames: ["create"],
        message: STORE_MESSAGE,
      },
    ],
    syntax: [
      ban(
        STORE_MESSAGE,
        "CallExpression[callee.name='createStore']:not(:function CallExpression)",
        "CallExpression[callee.callee.name='createStore']:not(:function CallExpression)",
      ),
    ],
  },
};

const GLOBAL_BANS = {
  localStorage: {
    ...storage("localStorage", "the theme setup"),
    ...imports(
      "Only lib/theme uses next-themes, which keeps the appearance in local storage (06d L8).",
      "next-themes",
      "next-themes/*",
    ),
  },
  sessionStorage: storage("sessionStorage", "the drafts store and dev/"),
  indexedDB: storage("indexedDB", "no file yet"),
  network: {
    globals: NETWORK.split("|").map((name) => ({
      name,
      message: NETWORK_MESSAGE,
    })),
    syntax: [
      ban(
        NETWORK_MESSAGE,
        `MemberExpression[object.name=/^(${GLOBALS})$/][property.name=/^(${NETWORK})$/]`,
        `MemberExpression[object.name=/^(${GLOBALS})$/][property.value=/^(${NETWORK})$/]`,
        "MemberExpression[property.name='sendBeacon']",
        "MemberExpression[property.value='sendBeacon']",
      ),
    ],
  },
  globalAlias: {
    syntax: [
      ban(
        "Use window, globalThis, self, document and navigator by name, never through another name or as an argument (06d L8 to L10).",
        `VariableDeclarator[init.type='Identifier'][init.name=/^(${ALIASED})$/]`,
        `AssignmentExpression[right.type='Identifier'][right.name=/^(${ALIASED})$/]`,
        `CallExpression > Identifier.arguments[name=/^(${ALIASED})$/]`,
      ),
    ],
  },
};

export const BANS = {
  ...IMPORT_BANS,
  ...STORE_BANS,
  ...GLOBAL_BANS,
  ...SYNTAX_BANS,
};
// The import, store, storage and network bans of 06d L2, L3, L6, L8 and L9, joined with the syntax bans.
