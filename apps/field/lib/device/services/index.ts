import { dataSource } from "@/lib/config/app-config";

import * as devicePhone from "./phone-service.device";
import * as mockPhone from "./phone-service.mock";

export const phoneService = dataSource === "http" ? devicePhone : mockPhone;
// Picks the phone's facts for the build's data source: the phone itself on live data, the scenario menu's fixtures on mock data.
