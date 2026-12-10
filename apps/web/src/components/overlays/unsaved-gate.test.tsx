import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { hrefFor } from "@/lib/navigation";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { useConfirmLeave, useUnsaved } from "@/lib/unsaved";

import { messagesOf } from "./message-test-kit";
import type * as DialogModule from "./unsaved-dialog";
import { UnsavedGate } from "./unsaved-gate";
import { unsavedWords } from "./unsaved-words";

const route = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => route }));
vi.mock("@/lib/drafts", () => ({ useDraftsCleared: () => undefined }));

const words = unsavedWords(messagesOf("states"));
const clicked = vi.fn();
const opened = vi.fn();
const chosen = vi.fn();
const code = vi.hoisted(() => ({ fails: false }));
vi.mock("./unsaved-dialog", async (original) => {
  const real = await original<typeof DialogModule>();
  return {
    get UnsavedDialog() {
      if (code.fails) throw new Error("the chunk did not load");
      return real.UnsavedDialog;
    },
  };
});
const REPORTS = hrefFor("reports.list", { workspaceId: NORTH.id });

function Page({ dirty }: { dirty: boolean }) {
  useUnsaved(dirty);
  const confirm = useConfirmLeave();
  const signOut = () => void confirm("signOut").then(clicked);
  return (
    <>
      <div onClickCapture={chosen}>
        <a
          href={`${REPORTS}?day=1#top`}
          onClick={(event) => {
            event.preventDefault();
            opened(event.currentTarget.getAttribute("href"));
          }}
        >
          {"Reports"}
        </a>
      </div>
      <a href={`${window.location.pathname}?figure=3`}>{"Figure"}</a>
      <a href="https://status.example/">{"Status"}</a>
      <a href={REPORTS} download>
        {"Excel"}
      </a>
      <a href={REPORTS} target="_blank" rel="noreferrer">
        {"Help"}
      </a>
      <button type="button" onClick={signOut}>
        {"Sign out"}
      </button>
    </>
  );
}

const show = (dirty: boolean) =>
  render(
    <UnsavedGate words={words}>
      <Page dirty={dirty} />
    </UnsavedGate>,
  );

const stopped = (name: string) => {
  const link = screen.getByRole("link", { name });
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  link.addEventListener("click", (each) => each.preventDefault(), {
    once: true,
  });
  let guarded = false;
  act(() => {
    document.addEventListener(
      "click",
      (each) => {
        guarded = each.defaultPrevented;
      },
      { capture: true, once: true },
    );
    link.dispatchEvent(event);
  });
  return guarded;
};

afterEach(() => {
  code.fails = false;
  vi.restoreAllMocks();
  [route.push, clicked, opened, chosen].forEach((each) => each.mockClear());
});

describe("UnsavedGate (06 §10, B57)", () => {
  it("asks in the browser's own box when its dialog can't load, and in the dialog the next time", async () => {
    code.fails = true;
    const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
    show(true);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(clicked).toHaveBeenCalledWith(false));
    expect(ask).toHaveBeenCalledOnce();
    expect(ask.mock.calls[0]?.[0]).toContain("Sign out without saving?");
    code.fails = false;
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    expect(ask).toHaveBeenCalledOnce();
  });

  it("asks before a link opens another page, and stays", async () => {
    show(true);
    expect(stopped("Reports")).toBe(true);
    const dialog = await screen.findByRole("alertdialog", {
      name: "Leave without saving?",
    });
    expect(dialog).toHaveTextContent("kept in this tab");
    const stay = screen.getByRole("button", { name: "Stay" });
    expect(stay).toHaveFocus();
    await userEvent.click(stay);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(opened).not.toHaveBeenCalled();
    expect(chosen).not.toHaveBeenCalled();
  });

  it("opens the link's page, query and hash when the person leaves", async () => {
    show(true);
    stopped("Reports");
    await userEvent.click(await screen.findByRole("button", { name: "Leave" }));
    await waitFor(() =>
      expect(opened).toHaveBeenCalledWith(`${REPORTS}?day=1#top`),
    );
    expect(chosen).toHaveBeenCalledOnce();
  });

  it("opens the page of a link that is gone by the time the person leaves", async () => {
    show(true);
    stopped("Reports");
    const leave = await screen.findByRole("button", { name: "Leave" });
    screen.getByText("Reports").remove();
    await userEvent.click(leave);
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith(`${REPORTS}?day=1#top`),
    );
  });

  it.each(["Figure", "Status", "Excel", "Help"])(
    "lets the same page, another site, a download and a new tab through: %s",
    (name) => {
      show(true);
      expect(stopped(name)).toBe(false);
    },
  );

  it("guards nothing while no form holds input", () => {
    show(false);
    expect(stopped("Reports")).toBe(false);
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);
  });

  it("holds back unload while a form holds input", () => {
    show(true);
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
  });

  it("tells a sign-out what would be lost, and lets it through on yes", async () => {
    show(true);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Sign out without saving?",
    });
    expect(dialog).toHaveTextContent(
      "What you typed on this page will be lost.",
    );
    const buttons = screen.getAllByRole("button", { name: "Sign out" });
    await userEvent.click(buttons.at(-1) as HTMLElement);
    await waitFor(() => expect(clicked).toHaveBeenCalledWith(true));
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);
  });
});
// Unit tests of the guard at the root: links that leave, the ones let through, unload, and an action that asks.
