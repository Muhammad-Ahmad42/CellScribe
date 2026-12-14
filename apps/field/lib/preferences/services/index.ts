import { dataSource } from "@/lib/config/app-config";

import * as memory from "./preferences-service.memory";
import * as secure from "./preferences-service.secure";

export const preferencesService = dataSource === "http" ? secure : memory;
// The preferences repository: on the phone with live data, in memory on mock data so the scenario menu starts clean.
