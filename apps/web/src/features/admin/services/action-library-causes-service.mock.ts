import { runMock } from "@/lib/mock";

import {
  ACTION_LIBRARY_SOURCE,
  mockCauses,
} from "../mocks/action-library-mock-state";
import type { ActionLibraryCausesService } from "./action-library-causes-service";

export const actionLibraryCausesService: ActionLibraryCausesService = {
  list: () => runMock(ACTION_LIBRARY_SOURCE, () => mockCauses()),
};
// The mock cause list for J13: the export's three causes, or none under its variant, under the admin scenario.
