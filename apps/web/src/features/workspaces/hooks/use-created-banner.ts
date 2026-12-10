"use client";

import { useQueryState } from "nuqs";
import { useEffect, useState } from "react";

const CREATED = "1";

export function useCreatedBanner(): boolean {
  const [created, setCreated] = useQueryState("created");
  const [shown] = useState(() => created === CREATED);
  useEffect(() => {
    if (created !== null) void setCreated(null);
  }, [created, setCreated]);
  return shown;
}
// Whether B3 has just created this workspace (B5 §8): read once from ?created=1, which then leaves the address.
