import { Platform } from "react-native";

import { radioFixtures } from "../mocks/radio.fixtures";
import {
  radioAvailableOn,
  subscribeRadioOn,
  type TelephonyModule,
} from "./telephony.device";

type Handler = (payload: unknown) => void;

function fakeModule(available = true) {
  const handlers: Record<string, Handler> = {};
  const module: TelephonyModule = {
    isAvailable: () => available,
    start: jest.fn(),
    stop: jest.fn(),
    addListener: (event, handler) => {
      handlers[event] = handler;
      return { remove: () => delete handlers[event] };
    },
  };
  return { module, handlers };
}

const listener = () => ({ onReading: jest.fn(), onError: jest.fn() });
const granted = () => Promise.resolve();

describe("K4 telephony module on the phone", () => {
  beforeAll(() => {
    Platform.OS = "android";
  });

  it("K4 reports the radio as not available without the module", () => {
    const radio = listener();
    expect(radioAvailableOn(null)).toBe(false);
    subscribeRadioOn(null, radio, granted);
    expect(radio.onError).toHaveBeenCalledWith(
      expect.objectContaining({ type: "/problems/radio-unavailable" }),
    );
  });

  it("K4 reports not available when the phone has no radio", () => {
    const { module } = fakeModule(false);
    const radio = listener();
    subscribeRadioOn(module, radio, granted);
    expect(radio.onError).toHaveBeenCalled();
    expect(module.start).not.toHaveBeenCalled();
  });

  it("K4 starts the sampler once permissions are asked and parses readings", async () => {
    const { module, handlers } = fakeModule();
    const radio = listener();
    const stop = subscribeRadioOn(module, radio, granted);
    await Promise.resolve();
    await Promise.resolve();
    expect(module.start).toHaveBeenCalledWith(1000);
    handlers.sample?.(radioFixtures.nrSa);
    handlers.sample?.({ rat: "satellite" });
    expect(radio.onReading).toHaveBeenCalledTimes(1);
    expect(radio.onReading).toHaveBeenCalledWith(radioFixtures.nrSa);
    stop();
    expect(module.stop).toHaveBeenCalled();
    expect(handlers.sample).toBeUndefined();
  });

  it("K4 passes a module failure on as a problem", () => {
    const { module, handlers } = fakeModule();
    const radio = listener();
    subscribeRadioOn(module, radio, granted);
    handlers.failure?.({
      type: "/problems/radio-permission",
      title: "Precise location needed",
      status: 0,
    });
    expect(radio.onError).toHaveBeenCalledWith(
      expect.objectContaining({ type: "/problems/radio-permission" }),
    );
  });
});
// Unit tests of the telephony module's edge: not available, permissions then start, readings parsed, failures passed on.
