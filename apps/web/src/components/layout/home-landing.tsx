import type { ReactNode } from "react";

import { readAccessWords } from "@/components/feedback/read-access-words";

import { HomeRedirect } from "./home-redirect";

export async function HomeLanding({ children }: { children: ReactNode }) {
  const words = await readAccessWords();
  return <HomeRedirect label={words.start.opening}>{children}</HomeRedirect>;
}
// The address /w/[workspaceId] (06 §3.3): reads the words on the server, then shows Home or opens the workspace's start route.
