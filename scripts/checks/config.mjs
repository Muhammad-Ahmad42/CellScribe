const word = (letters) => letters.join("");

export const LIMITS = {
  fileLines: 200,
  testFileLines: 250,
  functionLines: 40,
  closingCommentLength: 140,
  closingCommentWords: 3,
};

export const FAMILIES = {
  js: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"],
  python: [".py", ".pyi"],
  css: [".css"],
  hash: [".yml", ".yaml", ".toml", ".sh", ".conf", ".ini", ".cfg"],
  sql: [".sql"],
  html: [".html"],
  kotlin: [".kt", ".kts"],
};

export const HASH_NAMES = ["Dockerfile", "Caddyfile", "Makefile", ".gitignore", ".dockerignore", ".npmrc", ".prettierignore", ".eslintignore", ".editorconfig", ".gitattributes", "env.example"];

export const TYPESCRIPT = [".ts", ".tsx", ".mts", ".cts"];
export const COMPONENT_FILES = [".tsx", ".jsx"];
export const DOCUMENTS = [".md", ".mdx", ".txt"];

export const EXEMPT_PATHS = [
  /(^|\/)node_modules\//,
  /(^|\/)\.git\//,
  /^reference\//,
  /^docs\/sources\//,
  /(^|\/)(dist|build|coverage|out|\.next|\.next-agents|\.venv|__pycache__|test-results|playwright-report)\//,
  /(^|\/)generated\//,
  /\.(gen|generated)\.[a-z]+$/,
  /(^|\/)next-env\.d\.ts$/,
  /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock|uv\.lock|poetry\.lock|bun\.lockb?)$/,
  /(^|\/)fonts\/LICENSE\.txt$/,
  /^\.playwright-mcp\//,
];

export const SIZE_EXEMPT_PATHS = [/^packages\/contracts\/openapi\/cellscribe\.yaml$/];

export const TEST_PATHS = [/\.(test|spec)\.[a-z]+$/, /(^|\/)(tests?|__tests__|fixtures|mocks|e2e)\//, /(^|\/)(conftest|test_[^/]*)\.py$/];
export const PRODUCT_PATHS = [/^apps\//, /^packages\//];
export const UI_PATHS = [/^apps\/web\//, /^apps\/field\//, /^packages\/emails\//];
export const TOKEN_FILES = [/(^|\/)tokens\.[a-z]+$/, /(^|\/)styles\/(tokens|theme|motion)\.[a-z]+$/];
export const INLINE_STYLE_ALLOWED = [/\/components\/data-viz\//];
export const STYLE_PATHS = [/(^|\/)src\/styles\//];
export const COPY_JSON_PATHS = [/(^|\/)(messages|locales|fixtures|mocks|emails)\//];

export const ALLOWED_LITERALS = [];

export const DIRECTIVES = [
  /^#!/,
  /^\/\/\/\s*<reference\b/,
  /^\/\/\s*(eslint-|@ts-(expect-error|ignore|nocheck|check)|prettier-ignore|biome-ignore|v8 ignore|c8 ignore|@vitest-environment)/,
  /^\/\*\s*(eslint-|istanbul ignore|c8 ignore|v8 ignore|stylelint-|prettier-ignore|@vitest-environment)[\s\S]*\*\/$/,
  /^\/\*\*\s*@type\s[^\n]*\*\/$/,
  /^#\s*(type:\s*ignore|noqa|ruff:|pyright:|mypy:|pylint:|pragma:|syntax=|-\*-)/,
];

export const FORBIDDEN_WORDS = [
  { pattern: new RegExp(`\\b${word(["h", "s", "t"])}\\b`, "i"), label: "the three-letter consulting brand" },
  { pattern: new RegExp(`[a-z]*${word(["f", "r", "e", "e"])}[a-z]*`, "i"), label: "a word containing the four-letter word for no cost" },
];
// Settings for the rule checks: limits, file families, exempt paths (one from the size limit), tool directives and forbidden copy words.
