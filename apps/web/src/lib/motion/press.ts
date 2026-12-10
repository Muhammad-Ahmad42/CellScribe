const PRESSING_KEYS = ["Enter", "Space"];

const held = new Set<string>();
const waiting: (() => void)[] = [];
let watching = false;
let settling = false;

const pointerOf = (event: Event) =>
  `pointer ${Reflect.get(event, "pointerId")}`;
const keyOf = (event: Event) => String(Reflect.get(event, "code"));

function settle() {
  settling = true;
  setTimeout(() => {
    settling = false;
    if (held.size > 0) return;
    for (const go of waiting.splice(0)) go();
  });
}

function letGo(name: string) {
  if (held.delete(name)) settle();
}

function letAllGo(event: Event) {
  if (event.target instanceof Node && event.type === "blur") return;
  if (held.size === 0) return;
  held.clear();
  settle();
}

const ON: Readonly<Record<string, (event: Event) => void>> = {
  pointerdown: (event) => held.add(pointerOf(event)),
  pointerup: (event) => letGo(pointerOf(event)),
  pointercancel: (event) => letGo(pointerOf(event)),
  pointermove: (event) => {
    if (Reflect.get(event, "buttons") === 0) letGo(pointerOf(event));
  },
  keydown: (event) => {
    if (PRESSING_KEYS.includes(keyOf(event))) held.add(keyOf(event));
  },
  keyup: (event) => letGo(keyOf(event)),
  blur: letAllGo,
  contextmenu: letAllGo,
};

export function watchPress() {
  if (watching) return;
  watching = true;
  for (const [name, listener] of Object.entries(ON)) {
    window.addEventListener(name, listener, { capture: true, passive: true });
  }
}

export function pressEnded(): Promise<void> {
  return held.size > 0 || settling
    ? new Promise((resolve) => waiting.push(resolve))
    : Promise.resolve();
}
// Whether a pointer, Enter or Space is held, so a control is never replaced in the middle of its own press (the click would be lost).
