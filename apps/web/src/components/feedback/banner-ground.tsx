import type { ReactNode } from "react";

export function BannerGround({ children }: { children: ReactNode }) {
  return <div className="rounded-md bg-panel panel-backdrop">{children}</div>;
}
// The panel under a page banner's translucent tint, so its text and link keep 4.5:1 over the Midnight image (B48).
