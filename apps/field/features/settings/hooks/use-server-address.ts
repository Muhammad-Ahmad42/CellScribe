import { useSessionStore } from "@/lib/session/session-store";

export const useServerAddress = () =>
  useSessionStore((state) =>
    state.server
      ? state.server.replace(/^https?:\/\//, "").replace(/\/.*$/, "")
      : null,
  );
// The host of the server this phone is enrolled to, from the session store (lib/session has no hook for it yet).
