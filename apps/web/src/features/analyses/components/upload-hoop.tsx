import type { Geometry } from "../lib/shot-path";

type UploadHoopProps = { geo: Geometry; lit: boolean };

const NET = [
  "M32 48 L40 84",
  "M44 48 L46 84",
  "M56 48 L54 84",
  "M68 48 L60 84",
  "M34 58 H66",
  "M37 70 H63",
];

export function UploadHoop({ geo, lit }: UploadHoopProps) {
  const { left, top, size } = geo.hoop;
  return (
    <g transform={`translate(${left} ${top}) scale(${size / 100})`}>
      <rect
        x="22"
        y="4"
        width="56"
        height="34"
        rx="4"
        className="fill-surface-2 stroke-border-control"
        strokeWidth="2"
      />
      <path
        d={NET.join(" ")}
        fill="none"
        className="stroke-border-control"
        strokeWidth="1.5"
      />
      <ellipse
        cx="50"
        cy="42"
        rx="22"
        ry="5"
        fill="none"
        strokeWidth="4"
        className={lit ? "stroke-primary" : "stroke-text-muted"}
      />
    </g>
  );
}
// The hoop: backboard, net and rim; the rim lights up in the primary colour while files are aimed at it.
