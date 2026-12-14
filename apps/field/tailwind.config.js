const theme = require("@cellscribe/tokens/native/theme.json");

module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme,
};
// Tailwind 3 for NativeWind 4: the phone theme from packages/tokens replaces every default scale.
