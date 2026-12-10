import { config } from "zod/mini";

config({ jitless: true });

export * from "zod/mini";
// Zod Mini for every schema in the app: tree-shaken to what is used, and set to run without eval, which the policy forbids (ADR 0014).
