module.exports = function config(api) {
  api.cache(true);
  return {
    presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }], "nativewind/babel"],
  };
};
// Babel for the field app: Expo's preset with NativeWind's JSX source and its preset.
