"use client";

import dynamic from "next/dynamic";

export const ResetCard = dynamic(() =>
  import("./reset-card").then((module) => module.ResetCard),
);
// A5's card in its own chunk (P147), drawn by the server.
