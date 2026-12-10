import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createStore, type StoreApi } from "zustand";

import {
  createResourceStore,
  type ResourceStore,
} from "@/lib/store/create-resource-store";
import type { Subscribe } from "@/lib/store/resource-runner";
import type { Fetched } from "@/lib/store/resource-transitions";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";
import {
  useScopedStore,
  useScopeId,
  useShallowStore,
} from "@/lib/store/use-scoped-store";

interface Counter {
  count: number;
  label: string;
  bump(): void;
}

const makeCounter = () =>
  createStore<Counter>()((set) => ({
    count: 0,
    label: "approvals",
    bump: () => set((state) => ({ count: state.count + 1 })),
  }));

function CounterView({
  factory = makeCounter,
}: {
  factory?: () => StoreApi<Counter>;
}) {
  const store = useScopedStore("counter", factory);
  const { count, bump } = useShallowStore(store, (state) => ({
    count: state.count,
    bump: state.bump,
  }));
  return (
    <button type="button" aria-label={`${useScopeId()} count`} onClick={bump}>
      {count}
    </button>
  );
}

function LabelView({ onRender }: { onRender: (label: string) => void }) {
  const store = useScopedStore("counter", makeCounter);
  const { label } = useShallowStore(store, (state) => ({ label: state.label }));
  onRender(label);
  return <output>{label}</output>;
}

interface ResourceViewProps {
  fetch: () => Promise<Fetched<number>>;
  invalidatedBy: Subscribe;
  onStore: (store: ResourceStore<number>) => void;
}

function ResourceView({ fetch, invalidatedBy, onStore }: ResourceViewProps) {
  const store = useScopedStore("count", () =>
    createResourceStore(fetch, { invalidatedBy }),
  );
  onStore(store);
  return null;
}

describe("the store registry (06 §6.3)", () => {
  it("creates a store once per key and keeps it when its reader unmounts", () => {
    const factory = vi.fn(makeCounter);
    const { rerender } = render(
      <StoreRegistryProvider scope="w1">
        <CounterView factory={factory} />
      </StoreRegistryProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "w1 count" }));
    rerender(<StoreRegistryProvider scope="w1">{null}</StoreRegistryProvider>);
    rerender(
      <StoreRegistryProvider scope="w1">
        <CounterView factory={factory} />
      </StoreRegistryProvider>,
    );
    expect(factory).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "w1 count" })).toHaveTextContent(
      "1",
    );
  });

  it("starts a new registry for a new scope, so no data crosses scopes", () => {
    const { rerender } = render(
      <StoreRegistryProvider scope="w1">
        <CounterView />
      </StoreRegistryProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "w1 count" }));
    rerender(
      <StoreRegistryProvider scope="w2">
        <CounterView />
      </StoreRegistryProvider>,
    );
    expect(screen.getByRole("button", { name: "w2 count" })).toHaveTextContent(
      "0",
    );
  });

  it("re-renders a shallow slice only when it changes", () => {
    const onRender = vi.fn();
    render(
      <StoreRegistryProvider scope="w1">
        <LabelView onRender={onRender} />
        <CounterView />
      </StoreRegistryProvider>,
    );
    const before = onRender.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "w1 count" }));
    expect(screen.getByRole("button", { name: "w1 count" })).toHaveTextContent(
      "1",
    );
    expect(onRender.mock.calls.length).toBe(before);
  });

  it("refuses a scoped store outside a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<CounterView />)).toThrow(/StoreRegistryProvider/);
  });

  it("resets the old scope's stores, ending their subscriptions and late answers", async () => {
    let open: (value: Fetched<number>) => void = () => undefined;
    const fetch = vi.fn(
      () => new Promise<Fetched<number>>((resolve) => (open = resolve)),
    );
    const unsubscribe = vi.fn();
    const invalidatedBy = vi.fn<Subscribe>(() => unsubscribe);
    const stores: ResourceStore<number>[] = [];
    const view = (scope: string) => (
      <StoreRegistryProvider scope={scope}>
        <ResourceView
          fetch={fetch}
          invalidatedBy={invalidatedBy}
          onStore={(store) => stores.push(store)}
        />
      </StoreRegistryProvider>
    );
    const { rerender } = render(view("w1"));
    const old = stores[0];
    const loading = old?.getState().load();
    rerender(view("w2"));
    open({ data: 3 });
    await loading;
    expect(old?.getState().resource.status).toBe("idle");
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(stores.at(-1)).not.toBe(old);
  });
});
// Tests the store registry: get or create per key, data kept across remounts, a new scope resetting the old one, shallow slices.
