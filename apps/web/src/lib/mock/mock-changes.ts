import {
  getMockControls,
  scenarioFor,
  subscribeMockControls,
  variantFor,
} from "@/lib/mock/controls";

function snapshot(source: string | undefined): string {
  if (source === undefined) return JSON.stringify(getMockControls());
  return `${scenarioFor(source)}|${variantFor(source) ?? ""}`;
}

export function onMockControlsChanged(
  listener: () => void,
  source?: string,
): () => void {
  let last = snapshot(source);
  return subscribeMockControls(() => {
    const next = snapshot(source);
    if (next === last) return;
    last = next;
    listener();
  });
}
// Tells a store when the toolbar changes what a mock answers: for one source, its scenario or variant; with no source, any control.
