function isHosted(address: string): boolean {
  try {
    return new URL(address).protocol === "https:";
  } catch {
    return false;
  }
}

export function leaveForProvider(address: string): boolean {
  if (!isHosted(address)) return false;
  window.location.assign(address);
  return true;
}
// Sends the browser to the payment provider's hosted page (J18 §7); only an https address is followed.
