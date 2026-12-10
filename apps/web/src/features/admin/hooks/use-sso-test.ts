"use client";

import { useRef, useState } from "react";

import {
  causeLine,
  type PartErrorWords,
} from "@/components/feedback/access-words";

import { toSsoTest } from "../schemas/sso-form-schema";
import { connectionIssues } from "../schemas/sso-rules";
import type { SsoSettings, SsoTest } from "../schemas/sso-schema";
import { type SsoStore, testSso } from "../store/sso-store";
import type { SsoForm } from "./use-sso-form";

export type TestShown =
  | { kind: "testing" }
  | { kind: "done"; test: SsoTest }
  | { kind: "failed"; message: string };

type Options = {
  store: SsoStore;
  organisationId: string;
  settings: SsoSettings;
  api: SsoForm;
  access: PartErrorWords;
};

export function useSsoTest(options: Options) {
  const { store, organisationId, settings, api, access } = options;
  const [shown, setShown] = useState<TestShown | null>(null);
  const running = useRef(false);
  const test = async () => {
    if (running.current) return;
    const issues = connectionIssues(api.values, settings.secret_set);
    for (const { path, problem } of issues) {
      api.form.setError(path[0], { message: problem });
    }
    const [first] = issues;
    if (first) return api.form.setFocus(first.path[0]);
    running.current = true;
    setShown({ kind: "testing" });
    const outcome = await testSso(store, organisationId, toSsoTest(api.values));
    running.current = false;
    if (outcome.ok) return setShown({ kind: "done", test: outcome.test });
    setShown({ kind: "failed", message: causeLine(outcome.error, access) });
  };
  return { shown, testing: shown?.kind === "testing", test };
}
// J5's test (J5 §7): the form's connection values checked, sent as they are, and the result shown; nothing saved changes.
