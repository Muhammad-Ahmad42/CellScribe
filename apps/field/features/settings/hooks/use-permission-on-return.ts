import { useEffect } from "react";
import { AppState } from "react-native";

import { useReadPermission } from "./use-settings";

export function usePermissionOnReturn(): void {
  const readPermission = useReadPermission();
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void readPermission();
    });
    return () => subscription.remove();
  }, [readPermission]);
}
// Reads the notification permission again when the app returns to the front, as after Android's settings.
