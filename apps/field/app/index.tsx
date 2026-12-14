import { Redirect } from "expo-router";

import { useSessionStatus } from "@/lib/session/hooks";

export default function Index() {
  const status = useSessionStatus();
  if (status === "enrolled") return <Redirect href="/today" />;
  if (status === "tooOld") return <Redirect href="/update" />;
  return <Redirect href="/sign-in" />;
}
// The root path: sends the phone to Today, the update screen or sign-in, by its session.
