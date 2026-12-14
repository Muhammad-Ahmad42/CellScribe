const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

module.exports = withNativeWind(getDefaultConfig(__dirname), {
  input: require.resolve("@cellscribe/tokens/native/nativewind.css"),
});
// Metro for the field app: Expo's defaults, with NativeWind reading the phone theme from packages/tokens.
