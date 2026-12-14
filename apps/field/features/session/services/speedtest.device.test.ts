import { ProblemError } from "@/lib/http/problem";

import { runSpeedTestOn, type SpeedTestModule } from "./speedtest.device";

const SERVER = {
  url: "https://speedtest.example.com",
  token: "signed",
  expires_at: null,
};

function fakeModule(outcome: unknown) {
  let progress: ((payload: never) => void) | undefined;
  const module: SpeedTestModule = {
    run: jest.fn(() => {
      progress?.({ elapsed_s: 1, duration_s: 15, live_value: 210 } as never);
      return Promise.resolve(outcome);
    }),
    cancel: jest.fn(),
    addListener: (_event, handler) => {
      progress = handler as (payload: never) => void;
      return { remove: () => (progress = undefined) };
    },
  };
  return module;
}

describe("K5 speed-test module on the phone", () => {
  it("K5 runs a download on the configured server and reports progress", async () => {
    const done = {
      state: "done",
      value: 236,
      jitter_ms: null,
      stop_reason: null,
    };
    const module = fakeModule(done);
    const onProgress = jest.fn();
    const handle = runSpeedTestOn(module, SERVER, {
      kind: "download",
      onProgress,
    });
    await expect(handle.done).resolves.toEqual(done);
    expect(module.run).toHaveBeenCalledWith("download", SERVER.url, "signed");
    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({ elapsed_s: 1, live_value: 210 }),
    );
  });

  it("K5 cancels the running test", () => {
    const module = fakeModule({
      state: "stopped",
      value: null,
      jitter_ms: null,
      stop_reason: "stopped_by_you",
    });
    const handle = runSpeedTestOn(module, SERVER, {
      kind: "upload",
      onProgress: jest.fn(),
    });
    handle.stop();
    expect(module.cancel).toHaveBeenCalled();
  });

  it("K5 stops with server unreachable when no server is configured", async () => {
    const module = fakeModule(null);
    const handle = runSpeedTestOn(module, null, {
      kind: "latency",
      onProgress: jest.fn(),
    });
    await expect(handle.done).resolves.toMatchObject({
      stop_reason: "server_unreachable",
    });
    expect(module.run).not.toHaveBeenCalled();
  });

  it("K5 fails with speed test unavailable without the module", async () => {
    const handle = runSpeedTestOn(null, SERVER, {
      kind: "web",
      onProgress: jest.fn(),
    });
    await expect(handle.done).rejects.toBeInstanceOf(ProblemError);
  });

  it("K5 rejects an outcome the contract does not allow", async () => {
    const module = fakeModule({ state: "finished" });
    const handle = runSpeedTestOn(module, SERVER, {
      kind: "download",
      onProgress: jest.fn(),
    });
    await expect(handle.done).rejects.toThrow();
  });
});
// Unit tests of the speed-test module's edge: run with progress, cancel, no server, no module, and an outcome parsed at the edge.
