"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { InPlace } from "@/components/feedback/in-place";

import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageRead } from "./cell-page-read";

export type CellPageProps = {
  workspaceId: string;
  cellId: string;
  page: string;
  words: CellPageWords;
  access: AccessWords;
};

const CELL_ID = /^[1-9][0-9]{0,9}$/;

export function CellPage(props: CellPageProps) {
  const { workspaceId, cellId, page, words, access } = props;
  if (!CELL_ID.test(cellId)) {
    return <InPlace missing words={access} scope={{ workspaceId }} />;
  }
  const id = Number(cellId);
  return (
    <CellPageRead key={id} {...{ workspaceId, id, page, words, access }} />
  );
}
// D5, Cell page (D5 §1 to §13): an integer cell ID read in place of the route, or Page not found (A9) for any other.
