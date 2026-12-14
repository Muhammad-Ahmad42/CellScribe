import type { RadioReading } from "../schemas/radio";
import { location, sessionRecords } from "../services";
import { useFieldSessionStore, type Gate } from "./session-store";

const store = () => useFieldSessionStore.getState();
const patch = useFieldSessionStore.setState;
const now = () => new Date().toISOString();

function gateFor(access: string): Gate {
  if (access === "approximate" || access === "off") return access;
  return "refused";
}

async function begin(): Promise<void> {
  const visitId = store().visitId;
  if (!visitId) return;
  patch({ starting: true, ask: null });
  try {
    const session = await sessionRecords.startSession(visitId, now());
    store().setSession(session);
    store().say("recordingStarted");
    void location.startTracking().catch(() => undefined);
  } catch (error) {
    store().fail(error);
    store().tell({ key: "startFailed", tone: "alert" });
  } finally {
    patch({ starting: false });
  }
}

async function phoneStateStep(): Promise<void> {
  const access = await location.checkPhoneState();
  if (access === "ask") return patch({ ask: "phoneState" });
  patch({ phoneStateSkipped: access === "refused" });
  await begin();
}

export async function startSession(): Promise<void> {
  const access = await location.checkLocation();
  if (access === "ask") return patch({ ask: "location" });
  if (access !== "granted") return patch({ gate: gateFor(access) });
  patch({ gate: null });
  await phoneStateStep();
}

export async function answerAsk(accept: boolean): Promise<void> {
  const ask = store().ask;
  if (ask === "location") {
    if (!accept) return patch({ ask: null });
    const access = await location.requestLocation();
    if (access !== "granted")
      return patch({ ask: null, gate: gateFor(access) });
    patch({ ask: null });
    return phoneStateStep();
  }
  if (ask === "phoneState") {
    const access = accept ? await location.requestPhoneState() : "refused";
    patch({ phoneStateSkipped: access !== "granted" });
    await begin();
  }
}

async function changeState(
  next: "paused" | "recording",
  said: string,
  failed: string,
): Promise<void> {
  const session = store().context?.session;
  if (!session || store().busy) return;
  patch({ busy: true });
  try {
    store().setSession(
      await sessionRecords.setSessionState(session.id, next, now()),
    );
    store().say(said);
  } catch (error) {
    store().fail(error);
    store().tell({ key: failed, tone: "alert" });
  } finally {
    patch({ busy: false });
  }
}

export const pauseSession = () =>
  changeState("paused", "recordingPaused", "pauseFailed");
export const resumeSession = () =>
  changeState("recording", "recordingResumed", "resumeFailed");

export async function markPoint(reading: RadioReading | null): Promise<void> {
  const session = store().context?.session;
  if (!session) return;
  const serving = reading?.serving;
  const at = now();
  try {
    const cell = serving ? (serving.name ?? `PCI ${serving.pci}`) : "—";
    const updated = await sessionRecords.markPoint(session.id, {
      now: at,
      cell,
      rsrp: serving?.rsrp ?? null,
    });
    store().setSession(updated);
    store().tell({
      key: "marked",
      values: { n: updated.marked, at },
      tone: "status",
    });
    store().say("marked", { n: updated.marked, at });
  } catch {
    store().tell({ key: "markFailed", tone: "alert" });
  }
}

export async function stopSession(): Promise<string | null> {
  const session = store().context?.session;
  if (!session) return null;
  try {
    store().setSession(
      await sessionRecords.setSessionState(session.id, "stopped", now()),
    );
    store().say("sessionStopped");
    void location.stopTracking().catch(() => undefined);
    return session.id;
  } catch (error) {
    store().fail(error);
    store().tell({ key: "stopFailed", tone: "alert" });
    return null;
  }
}

export async function openSettings(): Promise<void> {
  await location.openSettings();
  const access = await location.checkLocation();
  patch({
    gate: access === "granted" || access === "ask" ? null : gateFor(access),
  });
}
// K4 and K5's session actions: the permission steps, start, pause, resume, mark a point and stop, each with its notice.
