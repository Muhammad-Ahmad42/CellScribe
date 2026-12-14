export const MAX_DOMAINS = 20;

export type DomainProblem = "domainInvalid" | "domainTwice" | "domainLimit";

const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const HOST = new RegExp(`^${LABEL}(?:\\.${LABEL})+$`);
const MAX_HOST_LENGTH = 253;

export const normaliseDomain = (text: string) => text.trim().toLowerCase();

export const isHostName = (domain: string) =>
  domain.length <= MAX_HOST_LENGTH && HOST.test(domain);

export function domainProblem(
  list: readonly string[],
  domain: string,
): DomainProblem | null {
  if (!isHostName(domain)) return "domainInvalid";
  if (list.includes(domain)) return "domainTwice";
  if (list.length >= MAX_DOMAINS) return "domainLimit";
  return null;
}

const ROW = /^\/?inside_domains[./](\d+)$/;

export function refusedDomains(fields: Record<string, unknown>): number[] {
  return Object.keys(fields).flatMap((field) => {
    const match = ROW.exec(field);
    return match ? [Number(match[1])] : [];
  });
}
// J10's company domain rules (J10 §8): lower-case host names, no repeat, at most 20; the 422 pointers.
