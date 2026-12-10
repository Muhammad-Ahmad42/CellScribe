"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { hrefFor } from "@/lib/navigation";
import { useScopedStore } from "@/lib/store";
import { useConfirmLeave } from "@/lib/unsaved";

import { openWorkspace } from "../lib/full-load";
import type { SetupCommonWords } from "../lib/setup-words";
import type { WorkspaceFormWords } from "../lib/workspace-form-words";
import type { Organisation } from "../schemas/organisation-schema";
import {
  createWorkspaceCreateStore,
  WORKSPACE_CREATE_KEY,
} from "../store/workspace-create-store";
import { useWorkspaceCreate } from "./use-workspace-create";
import { useWorkspaceForm } from "./use-workspace-form";

type Options = {
  organisationId: string;
  organisation: Organisation;
  words: WorkspaceFormWords;
  common: SetupCommonWords;
  fromWorkspaces: boolean;
};

export function useCreateWorkspace(options: Options) {
  const { organisationId, fromWorkspaces } = options;
  const [landed, setLanded] = useState<string | null>(null);
  const api = useWorkspaceForm(options.organisation, landed !== null);
  const store = useScopedStore(
    WORKSPACE_CREATE_KEY,
    createWorkspaceCreateStore,
  );
  const create = useWorkspaceCreate({
    ...options,
    store,
    api,
    rateLimited: options.common.rateLimited,
    onCreated: (created) => setLanded(created.workspace.id),
  });
  useEffect(() => {
    if (!landed) return;
    const href = hrefFor(
      "setup.checklist",
      { workspaceId: landed },
      { created: "1" },
    );
    openWorkspace(landed, href);
  }, [landed]);
  const router = useRouter();
  const confirmLeave = useConfirmLeave();
  const leave = async () => {
    if (!(await confirmLeave("leave"))) return;
    router.push(
      fromWorkspaces
        ? hrefFor("organisation.workspaces", { organisationId })
        : hrefFor("onboarding.organisation", { organisationId }),
    );
  };
  return { api, create, leave };
}
// B3's controls (B3 §5): the form, the creation, the landing on B5 by a full load, and Back or Cancel after the guard's question.
