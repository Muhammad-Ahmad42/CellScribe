"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type HTMLAttributes,
  type ReactNode,
} from "react";

import { tv } from "@/lib/styling/variants";

import { Button } from "./button";
import { Icon } from "./icon";
import type { Glyph } from "@/components/ui/icons";

export type DropPoint = { x: number; y: number };

const pointIn = (event: DragEvent<HTMLDivElement>): DropPoint => {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
};

const dropzone = tv({
  base: "flex flex-col items-center justify-center gap-2 rounded-lg border-(length:--drop-edge) border-dashed border-border-control bg-surface-2 p-6 text-center transition-colors",
  variants: {
    active: { true: "border-primary bg-primary-soft" },
  },
});

type DropzoneProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onDrop" | "onDragOver" | "onDragEnter" | "onDragLeave"
> & {
  buttonLabel: string;
  inputLabel?: string;
  icon?: Glyph;
  prompt?: string;
  accept?: string;
  multiple?: boolean;
  active?: boolean;
  onAim?: (point: DropPoint | null) => void;
  onFiles: (files: File[], point?: DropPoint) => void;
  children?: ReactNode;
};

export function Dropzone({
  buttonLabel,
  inputLabel,
  icon,
  prompt,
  accept,
  multiple,
  active,
  onAim,
  onFiles,
  className,
  children,
  ...rest
}: DropzoneProps) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length) onFiles(files);
    event.target.value = "";
  };
  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setOver(false);
    onAim?.(null);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) onFiles(files, pointIn(event));
  };
  return (
    <div
      {...rest}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
        onAim?.(pointIn(event));
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null))
          return;
        setOver(false);
        onAim?.(null);
      }}
      onDrop={drop}
      className={dropzone({ active: active ?? over, className })}
    >
      {icon ? (
        <Icon glyph={icon} size="xl" className="text-text-muted" />
      ) : null}
      <div className="flex items-center gap-2">
        {prompt ? <span className="font-medium">{prompt}</span> : null}
        <Button size="sm" onClick={() => input.current?.click()}>
          {buttonLabel}
        </Button>
      </div>
      {children}
      <input
        ref={input}
        type="file"
        tabIndex={-1}
        aria-hidden="true"
        aria-label={inputLabel}
        className="sr-only"
        accept={accept}
        multiple={multiple}
        onChange={choose}
      />
    </div>
  );
}
// The Dropzone (cs-drop): a dashed area that takes dropped files, shows a drag over it, or opens the file chooser from a button.
