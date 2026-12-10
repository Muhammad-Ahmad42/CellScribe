"use client";

import dynamic from "next/dynamic";

export const InvitationCard = dynamic(() =>
  import("./invitation-card").then((module) => module.InvitationCard),
);
// A2's card in its own chunk (P147), since the frame imports this feature's entry on every page; drawn by the server.
