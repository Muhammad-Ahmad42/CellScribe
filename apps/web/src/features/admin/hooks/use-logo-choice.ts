"use client";

import { useEffect, useRef, useState } from "react";

import { displayName, fillTemplate } from "@/lib/format";

import type { BrandingWords } from "../lib/branding-words";
import {
  checkLogoFile,
  checkLogoSize,
  type ImageSize,
  type LogoProblem,
  readImageSize,
} from "../lib/logo-checks";

export type ChosenFile = {
  file: File;
  url: string | null;
  size: ImageSize | null;
  problem: LogoProblem | null;
  refusedLine: string | null;
};

const revoke = (url: string | null | undefined) => {
  if (url) URL.revokeObjectURL(url);
};

async function inspect(file: File): Promise<ChosenFile> {
  const early = checkLogoFile(file);
  const base = { file, url: null, size: null, refusedLine: null };
  if (early) return { ...base, problem: early };
  const url = URL.createObjectURL(file);
  const size = await readImageSize(url);
  const problem = checkLogoSize(size);
  if (problem) revoke(url);
  return { ...base, url: problem ? null : url, size, problem };
}

function choiceStatus(next: ChosenFile, words: BrandingWords): string {
  const name = displayName(next.file.name);
  const line =
    next.refusedLine ?? (next.problem ? words.rules[next.problem] : null);
  return line
    ? fillTemplate(words.status.refused, { name, line })
    : fillTemplate(words.status.ready, { name });
}

export function useLogoChoice(words: BrandingWords) {
  const [chosen, setChosen] = useState<ChosenFile | null>(null);
  const [status, setStatus] = useState("");
  const held = useRef<ChosenFile | null>(null);
  const turn = useRef(0);
  const place = (next: ChosenFile | null) => {
    if (held.current?.url !== next?.url) revoke(held.current?.url);
    held.current = next;
    setChosen(next);
  };
  useEffect(() => () => revoke(held.current?.url), []);
  const choose = async (files: File[]) => {
    const [file] = files;
    if (!file) return;
    const mine = ++turn.current;
    const next = await inspect(file);
    if (mine !== turn.current) return revoke(next.url);
    place(next);
    setStatus(choiceStatus(next, words));
  };
  const clear = (announce: boolean) => {
    const name = held.current ? displayName(held.current.file.name) : "";
    turn.current += 1;
    place(null);
    setStatus(announce ? fillTemplate(words.status.removed, { name }) : "");
  };
  const refuse = (problem: LogoProblem, line: string) => {
    const current = held.current;
    if (!current) return;
    const next = { ...current, url: null, problem, refusedLine: line };
    place(next);
    setStatus(choiceStatus(next, words));
  };
  const ready = chosen && !chosen.problem ? chosen : null;
  return { chosen, ready, status, choose, clear, refuse };
}
// J20's chosen logo (J20 §7, §12): checked in the browser, shown through a blob: URL revoked when replaced or gone, and announced.
