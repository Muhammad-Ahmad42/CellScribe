"use client";

import { useEffect } from "react";

import { useReadVisit } from "./read-visit";

export function ForgetReads() {
  const visit = useReadVisit();
  useEffect(() => visit?.forget(), [visit]);
  return null;
}
// Stands in for parts a page hides: drops what they read, so they load again, never showing what is no longer true.
