export type Orbit = { rx: number; ry: number; turn: number };
export type SkyPoint = { x: number; y: number };

const RAD = Math.PI / 180;

export const ORBITS: readonly Orbit[] = [
  { rx: 700, ry: 150, turn: -10 },
  { rx: 640, ry: 300, turn: -32 },
  { rx: 760, ry: 260, turn: 24 },
];

export function halfOrbit({ rx, ry }: Orbit, front: boolean): string {
  return `M ${-rx} 0 A ${rx} ${ry} 0 0 ${front ? 0 : 1} ${rx} 0`;
}

function around(angle: number, radius: number): SkyPoint {
  return {
    x: Math.round(Math.cos(angle * RAD) * radius),
    y: Math.round(Math.sin(angle * RAD) * radius),
  };
}

export const MESH: readonly SkyPoint[] = [
  around(-168, 610),
  around(-148, 560),
  around(-126, 640),
  around(-104, 585),
  around(-76, 620),
  around(-52, 560),
  around(-30, 650),
  around(-10, 600),
];

export const MESH_LINES: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [1, 3],
  [4, 6],
];

export const PARTICLES: readonly SkyPoint[] = [
  140, 200, 255, 305, 20, 330, 95, 175, 230, 285, 60, 160, 210, 345,
].map((angle, index) => around(angle, 540 + ((index * 53) % 230)));
// The sky around the globe in its own units (radius 500): the orbits, the mesh above the rim and the drifting particles.
