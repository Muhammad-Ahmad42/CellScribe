"use client";

import dynamic from "next/dynamic";

export const FailedCard = dynamic(() =>
  import("./failed-card").then((module) => module.FailedCard),
);
// A7's card in its own chunk (P147), drawn by the server.
