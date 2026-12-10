import type { ComplaintCell } from "../schemas/complaint-schema";

export const nr04122: ComplaintCell = {
  id: 4182,
  name: "NR_0412_2",
  site_label: "site 0412 · sector 2",
  result: "below_normal",
  result_label: "Below its normal from 15 to 17 Nov",
  figures: [
    {
      kpi_name: "PSCell change success",
      day: "2026-11-17",
      value: 51.5,
      normal: 74.5,
      unit: "%",
    },
  ],
};

export const nr04123: ComplaintCell = {
  id: 4183,
  name: "NR_0412_3",
  site_label: "site 0412 · sector 3",
  result: "normal",
  result_label: "Normal on every day checked",
  figures: [],
};

export const nr01741: ComplaintCell = {
  id: 1741,
  name: "NR_0174_1",
  site_label: "site 0174 · sector 1",
  result: "outage",
  result_label: "Outage on 12 Nov, restored the same day",
  figures: [],
};

export const nr00731: ComplaintCell = {
  id: 731,
  name: "NR_0073_1",
  site_label: "site 0073 · sector 1",
  result: "normal",
  result_label: "Normal on every day checked",
  figures: [],
};

export const noDataCell: ComplaintCell = {
  id: 902,
  name: "NR_0090_2",
  site_label: "site 0090 · sector 2",
  result: "no_data",
  result_label: "No KPI data for these days",
  figures: [],
};
// Mock only: the cells F8's fixtures name, as the check found them: below normal, normal, an outage, and one with no data.
