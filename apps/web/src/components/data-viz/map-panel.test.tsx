import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { doubles, mapLabels as labels, mapScene as scene } from "./map-double";
import { MapPanel, type MapPanelProps } from "./map-panel";

vi.mock("motion/react", async (original) => ({
  ...(await original<object>()),
  useReducedMotion: () => doubles.reduced,
}));

vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));

vi.mock("maplibre-gl", async () =>
  (await import("./map-double")).maplibreDouble(),
);

function show(extra: Partial<MapPanelProps> = {}) {
  const onSelect = vi.fn();
  const props: MapPanelProps = {
    form: "network",
    scene,
    selectedId: null,
    onSelect,
    labels,
    ...extra,
  };
  const view = render(<MapPanel {...props} />);
  return { onSelect, view, props };
}

async function ready() {
  await waitFor(() => expect(doubles.maps.length).toBeGreaterThan(0));
  const map = doubles.maps[doubles.maps.length - 1]!;
  act(() => map.fire("load"));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeEnabled(),
  );
  return map;
}

beforeEach(() => {
  doubles.maps.length = 0;
  doubles.noWebgl = false;
  doubles.reduced = false;
});

describe("MapPanel", () => {
  it("D6 moves the map without dragging", async () => {
    show();
    const map = await ready();
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Pan north" }));
    fireEvent.click(screen.getByRole("button", { name: "Pan west" }));
    expect(map.calls.zoomIn?.[0]).toEqual([{ duration: 0 }]);
    expect(map.calls.zoomOut).toHaveLength(1);
    expect(map.calls.panBy).toEqual([
      [[0, -50], { duration: 0 }],
      [[-100, 0], { duration: 0 }],
    ]);
    for (const name of ["Pan south", "Pan east", "Fit to sites"]) {
      expect(screen.getByRole("button", { name })).toBeEnabled();
    }
  });

  it("D6 pans and zooms the focused map from the keyboard", async () => {
    show();
    const map = await ready();
    const group = screen.getByRole("group", { name: labels.map });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    fireEvent.keyDown(group, { key: "ArrowDown" });
    fireEvent.keyDown(group, { key: "+" });
    fireEvent.keyDown(group, { key: "-" });
    expect(map.calls.panBy).toHaveLength(2);
    expect(map.calls.zoomIn).toHaveLength(1);
    expect(map.calls.zoomOut).toHaveLength(1);
  });

  it("D6 selects a site by clicking its sector and says what is selected", async () => {
    const { onSelect, view, props } = show();
    const map = await ready();
    act(() => map.layerClick?.({ features: [{ properties: { id: "0412" } }] }));
    expect(onSelect).toHaveBeenCalledWith("0412");
    view.rerender(<MapPanel {...props} selectedId="0412" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "0412: 3 cells, critical",
    );
    await waitFor(() => expect(map.calls.easeTo).toHaveLength(1));
    expect(map.calls.easeTo?.[0]?.[0]).toMatchObject({ duration: 200 });
  });

  it("D6 jumps to a selection under reduced motion", async () => {
    doubles.reduced = true;
    const { view, props } = show();
    const map = await ready();
    view.rerender(<MapPanel {...props} selectedId="0174" />);
    await waitFor(() => expect(map.calls.easeTo).toHaveLength(1));
    expect(map.calls.easeTo?.[0]?.[0]).toMatchObject({ duration: 0 });
  });

  it("K14 selects a numbered point", async () => {
    const { onSelect } = show({ form: "session" });
    await ready();
    const point = screen.getByRole("button", { name: "Point 1" });
    fireEvent.click(point);
    expect(onSelect).toHaveBeenCalledWith("p1");
    expect(point).toHaveTextContent("1");
  });

  it("D6 keeps the map over the local style when tiles fail, and retries", async () => {
    const onFailure = vi.fn();
    show({ attribution: { text: "© OpenStreetMap contributors" }, onFailure });
    const map = await ready();
    act(() => map.fire("error", { sourceId: "base" }));
    expect(await screen.findByText(labels.tilesFailed)).toBeInTheDocument();
    expect(onFailure).toHaveBeenCalledWith("tiles");
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeEnabled();
    expect(
      screen.getByText("© OpenStreetMap contributors"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(doubles.maps).toHaveLength(2));
    expect(map.calls.remove).toHaveLength(1);
  });

  it("K14 says so when the browser has no WebGL", async () => {
    doubles.noWebgl = true;
    const onFailure = vi.fn();
    show({ onFailure });
    expect(await screen.findByText(labels.noWebgl)).toBeInTheDocument();
    expect(onFailure).toHaveBeenCalledWith("webgl");
    expect(screen.queryByRole("button", { name: "Zoom in" })).toBeNull();
  });

  it("D6 removes the map when it unmounts", async () => {
    const { view } = show();
    const map = await ready();
    view.unmount();
    expect(map.calls.remove).toHaveLength(1);
  });
});
// Unit tests of MapPanel against a double of MapLibre: buttons, keys, selection, reduced motion, tile failure and no WebGL.
