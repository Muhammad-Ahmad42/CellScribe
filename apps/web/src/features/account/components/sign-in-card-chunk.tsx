"use client";

import dynamic from "next/dynamic";

export const SignInCard = dynamic(() =>
  import("./sign-in-card").then((module) => module.SignInCard),
);
// A1's card in its own chunk (P147), since the frame imports this entry on every page; drawn by the server.
