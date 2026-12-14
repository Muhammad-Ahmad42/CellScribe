module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
  moduleNameMapper: {
    "\\.css$": "<rootDir>/test/style-stub.js",
    "^@/(.*)$": "<rootDir>/$1",
    "^lucide-react-native$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js",
  },
  transformIgnorePatterns: [
    "node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|expo-router|react-navigation|@react-navigation/.*|nativewind|react-native-css-interop|lucide-react-native|react-native-svg|use-intl|intl-messageformat|@formatjs/.*|@schummar/.*|@cellscribe/.*))",
  ],
};
// Jest for the field app: the jest-expo preset, the path alias, and CSS imports stubbed.
