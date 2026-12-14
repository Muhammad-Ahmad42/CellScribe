import { cssInterop } from "nativewind";
import { TextInput } from "react-native";

cssInterop(TextInput, {
  className: { target: "style", nativeStyleToProp: { textAlign: true } },
  placeholderClassName: {
    target: false,
    nativeStyleToProp: { color: "placeholderTextColor" },
  },
});

declare module "react-native" {
  interface TextInputProps {
    placeholderClassName?: string;
  }
}
// Lets a TextInput take its placeholder colour from a class, so the colour comes from the tokens.
