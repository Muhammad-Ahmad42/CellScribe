import {
  controlPoint,
  type Box,
  type Geometry,
  type Point,
} from "../lib/shot-path";

type UploadAimProps = { from: Point; geo: Geometry; box: Box };

export function UploadAim({ from, geo, box }: UploadAimProps) {
  const via = controlPoint(from, geo.rim, box.height);
  return (
    <path
      d={`M ${from.x} ${from.y} Q ${via.x} ${via.y} ${geo.rim.x} ${geo.rim.y}`}
      fill="none"
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="1 9"
      className="stroke-primary"
    />
  );
}
// The aim: a dotted arc from the pointer to the rim while files are dragged over the court.
