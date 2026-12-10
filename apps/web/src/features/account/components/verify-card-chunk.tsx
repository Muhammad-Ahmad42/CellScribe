"use client";

import dynamic from "next/dynamic";

export const VerifyCard = dynamic(() =>
  import("./verify-card").then((module) => module.VerifyCard),
);
// A3's card in its own chunk (P147), drawn by the server.
