"use client";

import { useState } from "react";

import { displayName, fillTemplate } from "@/lib/format";

import type { LicenceWords } from "../lib/licence-words";
import {
  checkLicenceFile,
  type LicenceFileProblem,
} from "../schemas/licence-file";

export type ChosenLicence = { file: File; problem: LicenceFileProblem | null };

export function useLicenceChoice(words: LicenceWords) {
  const [chosen, setChosen] = useState<ChosenLicence | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const choose = (files: File[]) => {
    const [file] = files;
    if (!file) return;
    const problem = checkLicenceFile(file);
    const name = displayName(file.name);
    setChosen({ file, problem });
    setRefusal(null);
    const line = problem ? words.rules[problem] : null;
    setStatus(
      line
        ? fillTemplate(words.status.refused, { name, line })
        : fillTemplate(words.status.ready, { name }),
    );
  };
  const clear = (announce: boolean) => {
    const name = chosen ? displayName(chosen.file.name) : "";
    setChosen(null);
    setRefusal(null);
    setStatus(announce ? fillTemplate(words.status.removed, { name }) : "");
  };
  const line =
    refusal ?? (chosen?.problem ? words.rules[chosen.problem] : null);
  return { chosen, line, status, choose, clear, refuse: setRefusal };
}
// J19's chosen file (J19 §7, §12): one file checked in the browser, its line, and a polite status; the API's refusals are the real ones.
