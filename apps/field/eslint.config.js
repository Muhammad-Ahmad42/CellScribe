const { defineConfig, globalIgnores } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  { files: ["*.config.js"], languageOptions: { globals: { __dirname: "readonly" } } },
  { settings: { react: { version: "19.3" }, "import/resolver": { typescript: { project: `${__dirname}/tsconfig.json` } } } },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "no-console": "error",
    },
  },
  {
    files: ["app/**/*.tsx", "components/**/*.tsx", "features/*/components/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["axios", "**/services/*", "**/mocks/*", "**/*.fixtures"], message: "Components read stores through hooks; only services import Axios or fixtures." }] },
      ],
    },
  },
  globalIgnores(["node_modules/**", ".expo/**", "android/**", "ios/**", "coverage/**"]),
]);
// ESLint for the field app: Expo's rules, strict types, and the data-path boundary for components.
