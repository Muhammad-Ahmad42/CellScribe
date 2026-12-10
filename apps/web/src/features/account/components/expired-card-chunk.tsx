"use client";

import dynamic from "next/dynamic";

export const ExpiredCard = dynamic(() =>
  import("./expired-card").then((module) => module.ExpiredCard),
);
// A6's card in its own chunk (P147), drawn by the server.
