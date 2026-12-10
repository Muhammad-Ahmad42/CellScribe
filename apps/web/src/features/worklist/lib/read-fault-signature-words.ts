import { getMessages } from "next-intl/server";

import * as z from "@/lib/zod";

import {
  type FaultSignatureWords,
  faultSignatureSchema,
} from "./fault-signature-words";
import { sharedSchema, statesSchema } from "./worklist-words";

const treeSchema = z.object({
  worklist: z.object({
    faultSignatures: z.unknown(),
    shared: z.unknown(),
  }),
  states: statesSchema,
});

export async function readFaultSignatureWords(): Promise<FaultSignatureWords> {
  const tree = treeSchema.parse(await getMessages());
  return {
    own: faultSignatureSchema.parse(tree.worklist.faultSignatures),
    shared: sharedSchema.parse(tree.worklist.shared),
    states: tree.states,
  };
}
// Reads D7's words on the server, checked by Zod, with the worklist's shared words and the states' cause lines.
