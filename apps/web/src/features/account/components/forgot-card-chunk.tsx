"use client";

import dynamic from "next/dynamic";

export const ForgotCard = dynamic(() =>
  import("./forgot-card").then((module) => module.ForgotCard),
);
// A4's card in its own chunk (P147), drawn by the server.
