import { describe, expect, it } from "vitest";

import { ballPhase, ballTarget } from "./shot-fate";
import {
  controlPoint,
  courtGeometry,
  mirrorX,
  pointAt,
  RIM_AT,
  seamPath,
  shotPoint,
  spread,
} from "./shot-path";

const box = { width: 600, height: 300, rtl: false };

describe("E3 shot path", () => {
  it("E3 starts at the launch point and ends at the rim", () => {
    const from = { x: 100, y: 270 };
    const to = { x: 500, y: 60 };
    const via = controlPoint(from, to, 300);
    expect(via).toEqual({ x: 300, y: 0 });
    expect(pointAt(from, via, to, 0)).toEqual(from);
    expect(pointAt(from, via, to, 1)).toEqual(to);
  });

  it("E3 keeps the control point inside the court", () => {
    const via = controlPoint({ x: 0, y: 40 }, { x: 10, y: 40 }, 300);
    expect(via.y).toBe(0);
  });

  it("E3 reaches the rim at 0.92 and the net's bottom at 1", () => {
    const geo = courtGeometry(box);
    const from = { x: 100, y: geo.floor };
    expect(shotPoint(from, geo, box.height, 0)).toEqual(from);
    expect(shotPoint(from, geo, box.height, RIM_AT).x).toBeCloseTo(geo.rim.x);
    expect(shotPoint(from, geo, box.height, RIM_AT).y).toBeCloseTo(geo.rim.y);
    const end = shotPoint(from, geo, box.height, 1);
    expect(end.x).toBeCloseTo(geo.rim.x);
    expect(end.y).toBeCloseTo(geo.rim.y + geo.net);
  });

  it("E3 puts the hoop on the end side and mirrors it for right to left", () => {
    const ltr = courtGeometry(box);
    const rtl = courtGeometry({ ...box, rtl: true });
    expect(ltr.rim.x).toBeGreaterThan(box.width / 2);
    expect(rtl.rim.x).toBeCloseTo(mirrorX(ltr.rim.x, box.width));
  });

  it("E3 spreads files along the floor inside the court", () => {
    expect(spread(300, 0, 3, 40, 600)).toBe(260);
    expect(spread(300, 2, 3, 40, 600)).toBe(340);
    expect(spread(5, 0, 1, 40, 600)).toBe(20);
  });

  it("E3 spins the ball's seams with the distance flown", () => {
    const centre = { x: 50, y: 50 };
    expect(seamPath(centre, 10, 0)).toBe("M40 50L60 50M50 40L50 60");
    expect(seamPath(centre, 10, 1)).toBe(seamPath(centre, 10, 0));
    expect(seamPath(centre, 10, 0.125)).not.toBe(seamPath(centre, 10, 0));
  });

  it("E3 gives each row state its ball phase", () => {
    expect(ballPhase({ kind: "ready", queued: true })).toBe("rest");
    expect(ballPhase({ kind: "refused", reason: "too_large" })).toBe("refuse");
    expect(ballPhase({ kind: "uploading", percent: 40 })).toBe("fly");
    expect(ballPhase({ kind: "broken", cause: "network" })).toBe("fall");
    expect(ballTarget({ kind: "uploading", percent: 50 })).toBeCloseTo(0.46);
    expect(ballTarget({ kind: "broken", cause: "server" })).toBeNull();
    expect(ballTarget({ kind: "ready", queued: false })).toBe(0);
  });
});
// Tests of the shot's geometry and of the ball phase each row state gives.
