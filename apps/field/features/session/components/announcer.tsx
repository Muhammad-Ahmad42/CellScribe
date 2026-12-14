import { useEffect, useRef, useState } from "react";
import { Text } from "react-native";

export const ANNOUNCE_WINDOW_MS = 10000;

type AnnouncerProps = { text: string | null; stamp: number; urgent?: boolean };

export function Announcer({ text, stamp, urgent = false }: AnnouncerProps) {
  const [spoken, setSpoken] = useState("");
  const last = useRef(0);
  useEffect(() => {
    if (!text) return;
    const wait = urgent
      ? 0
      : Math.max(0, last.current + ANNOUNCE_WINDOW_MS - Date.now());
    const timer = setTimeout(() => {
      last.current = Date.now();
      setSpoken(text);
    }, wait);
    return () => clearTimeout(timer);
  }, [text, stamp, urgent]);
  return (
    <Text
      accessibilityLiveRegion="polite"
      className="absolute h-0 w-0 overflow-hidden"
    >
      {spoken}
    </Text>
  );
}
// A hidden polite live region: state changes at most once every 10 s, merged to the latest; actions the person took at once.
