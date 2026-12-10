import { kpiRow } from "./verification-rows";
import {
  AVAILABILITY,
  DROPS,
  PSCELL,
  RRC,
  THROUGHPUT,
} from "./verification-seed";

export const passedKpis = [
  kpiRow(PSCELL, "target", {
    before: 74.5,
    after: 92,
    p: 0.001,
    samples: [68420, 29310],
    result: "improved",
  }),
  kpiRow(AVAILABILITY, "guard", {
    before: 99.6,
    after: 99.7,
    test: "mann_whitney",
    p: 0.41,
    samples: [3864, 1656],
    result: "held",
  }),
  kpiRow(RRC, "guard", {
    before: 99.1,
    after: 99.2,
    p: 0.38,
    samples: [412300, 176900],
    result: "held",
  }),
  kpiRow(DROPS, "guard", {
    before: 0.62,
    after: 0.58,
    p: 0.21,
    samples: [389100, 167200],
    result: "held",
  }),
  kpiRow(THROUGHPUT, "guard", {
    before: 61.2,
    after: 63.8,
    p: 0.04,
    samples: [3864, 1656],
    result: "improved",
  }),
];

export const failedKpis = [
  kpiRow(PSCELL, "target", {
    before: 74.5,
    after: 75.1,
    p: 0.09,
    samples: [11920, 5110],
    result: "held",
  }),
  kpiRow(RRC, "guard", {
    before: 99.1,
    after: 98.9,
    p: 0.07,
    samples: [71800, 30700],
    result: "worse_within_tolerance",
  }),
  kpiRow(DROPS, "guard", {
    before: 0.62,
    after: 0.91,
    p: 0.001,
    samples: [67400, 28900],
    result: "worse_beyond_tolerance",
  }),
  kpiRow(THROUGHPUT, "guard", {
    before: 60.4,
    after: 60.1,
    p: 0.52,
    samples: [672, 288],
    result: "held",
  }),
];

export const notEnoughKpis = [
  kpiRow(THROUGHPUT, "target", {
    before: null,
    after: null,
    p: null,
    samples: [168, 9],
    result: "not_enough_data",
  }),
  kpiRow(RRC, "guard", {
    before: null,
    after: null,
    p: null,
    samples: [17900, 840],
    result: "not_enough_data",
  }),
  kpiRow(DROPS, "guard", {
    before: null,
    after: null,
    p: null,
    samples: [16800, 790],
    result: "not_enough_data",
  }),
  kpiRow(AVAILABILITY, "guard", {
    before: 99.8,
    after: 99.8,
    test: "mann_whitney",
    p: 0.88,
    samples: [168, 72],
    result: "held",
  }),
];
// Mock only: the KPI rows of D10's verdicts: the passed one (the source's 74.5% to 92.0%, p 0.001), a failed guard, and too few samples.
