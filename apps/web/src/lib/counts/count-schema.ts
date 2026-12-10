import * as z from "@/lib/zod";

export const countSchema = z.object({ count: z.int().check(z.gte(0)) });

export type Count = z.infer<typeof countSchema>;
// The Zod schema of the { count } answer both counts share (approvals waiting, unread notifications), checked against the contract's Count.
