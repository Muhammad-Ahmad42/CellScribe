"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { profileSource } from "../store/profile-store";

export function useProfile() {
  const view = useRead(profileSource);
  const store = useScopedStore(profileSource.key, profileSource.create);
  return { ...view, store };
}
// J1's read of the person (J1 §6): opened once per visit, with the store its save writes through.
