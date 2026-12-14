import { createElement } from "react";
import type { LucideIcon } from "lucide-react-native";
import { cssInterop } from "nativewind";

import { metrics, type IconSize } from "@/lib/theme/metrics";

export type Glyph = LucideIcon;

const styled = new WeakSet<Glyph>();

function withClassName(glyph: Glyph): Glyph {
  if (!styled.has(glyph)) {
    cssInterop(glyph, {
      className: { target: "style", nativeStyleToProp: { color: true } },
    });
    styled.add(glyph);
  }
  return glyph;
}

type IconProps = {
  glyph: Glyph;
  size?: IconSize;
  className?: string;
};

export function Icon({
  glyph,
  size = "md",
  className = "text-text",
}: IconProps) {
  return createElement(withClassName(glyph), {
    size: metrics.icon[size],
    strokeWidth: 1.75,
    className,
    accessibilityElementsHidden: true,
    importantForAccessibility: "no",
  });
}
// The Icon: a lucide glyph at stroke 1.75 in the four token sizes, coloured by a text class, hidden from TalkBack.
