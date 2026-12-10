import { type AppError, needsFreshCheck } from "@/lib/errors";

export type AccessRefusal =
  | "mfa"
  | "exists"
  | "roleNotOffered"
  | "lastAdmin"
  | "changed"
  | "ended"
  | "forbidden"
  | "failed";

export function isProblem(error: AppError, name: string): boolean {
  return error.type?.endsWith(`/${name}`) ?? false;
}

export function refusalOf(error: AppError): AccessRefusal {
  if (needsFreshCheck(error)) return "mfa";
  if (isProblem(error, "membership-exists")) return "exists";
  if (isProblem(error, "last-workspace-admin")) return "lastAdmin";
  if (error.status === 412) return "changed";
  if (error.status === 422) return "roleNotOffered";
  if (error.kind === "not_found") return "ended";
  if (error.kind === "permission") return "forbidden";
  return "failed";
}
// Sorts I2's write failures by what the page does (I2 §8): the fresh check, 409, 412, 422, 404, 403, or a failed write to try again.
