import type {
  ForecastGroup,
  ForecastGroupPage,
} from "../schemas/forecast-schema";

export const FORECAST_NORTH_CLUSTER_ID = "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60";
export const FORECAST_SOUTH_CLUSTER_ID = "019a6f42-9e43-7f50-9b6c-3e4f5a6b7c82";

const north: ForecastGroup = {
  id: FORECAST_NORTH_CLUSTER_ID,
  kind: "cluster",
  name: "North cluster",
  cell_count: 214,
};

const south: ForecastGroup = {
  id: FORECAST_SOUTH_CLUSTER_ID,
  kind: "cluster",
  name: "South cluster",
  cell_count: 187,
};

export const groupsNorth: ForecastGroupPage = {
  data: [north, south],
  next_cursor: null,
};

export const groupRefOf = ({ id, kind, name }: ForecastGroup) => ({
  id,
  kind,
  name,
});

export const forecastGroups = { north, south };
// D8's groups (D8 §6, the Inputs board's "Group" select): North cluster and South cluster.
