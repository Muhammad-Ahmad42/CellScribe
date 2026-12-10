export const PASSWORD_START = "/auth/change-password";
export const RETURN_STATUS = "kc_action_status";

export function passwordStartHref(returnTo: string): string {
  const query = new URLSearchParams({
    kc_action: "UPDATE_PASSWORD",
    return_to: returnTo,
  });
  return `${PASSWORD_START}?${query.toString()}`;
}

export function passwordReturnHref(returnTo: string, status: string): string {
  const query = new URLSearchParams({ [RETURN_STATUS]: status });
  return `${returnTo}?${query.toString()}`;
}
// J1's password addresses (ADR 0010 · J1-Q1): the web tier's start of Keycloak's update-password action, and the return to J1.
