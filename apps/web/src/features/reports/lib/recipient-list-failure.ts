import type { AppError } from "@/lib/errors";

export type FormBanner =
  "sendFailed" | "sendTimeout" | "changed" | "waiting" | "rateLimited";

export type FormFailure =
  | { banner: FormBanner; field?: undefined }
  | {
      field: "name" | `added.${number}.address`;
      message: string;
      banner?: undefined;
    };

const ADDS = /^adds\.(\d+)\.address$/;
const MEMBERS = /^members\.(\d+)\.address$/;

function fieldOf(error: AppError): FormFailure | null {
  for (const [path, messages] of Object.entries(error.fields)) {
    const message = messages[0];
    if (!message) continue;
    if (path === "name" || path === "rename") return { field: "name", message };
    const row = ADDS.exec(path) ?? MEMBERS.exec(path);
    if (row) return { field: `added.${Number(row[1])}.address`, message };
  }
  return null;
}

export function formFailure(error: AppError, nameTaken: string): FormFailure {
  if (error.type === "/problems/list-name-taken") {
    return fieldOf(error) ?? { field: "name", message: nameTaken };
  }
  if (error.type === "/problems/list-change-waiting")
    return { banner: "waiting" };
  if (error.kind === "conflict") return { banner: "changed" };
  const field = error.kind === "validation" ? fieldOf(error) : null;
  if (field) return field;
  if (error.kind === "rate_limited") return { banner: "rateLimited" };
  return { banner: error.cause === "timeout" ? "sendTimeout" : "sendFailed" };
}
// What a refused list send shows (J11 §8): a taken name or address under its field, the 409 and 412 banners, else the send banners.
