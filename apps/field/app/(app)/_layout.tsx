import { Stack } from "expo-router";
import { useReduceMotion } from "@/lib/theme/use-reduce-motion";

export default function AppLayout() {
  const reduceMotion = useReduceMotion();
  return <Stack screenOptions={{ headerShown: false, animation: reduceMotion ? "fade" : "default" }} />;
}
// The enrolled app's stack: the tabs, then the visit screens pushed over them.
