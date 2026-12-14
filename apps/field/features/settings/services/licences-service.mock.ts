import { licenceFixtures } from "../mocks/licences.fixtures";
import { licenceSchema, type Licence } from "../schemas/settings";

export async function readLicences(): Promise<Licence[]> {
  return licenceSchema.array().parse(licenceFixtures.sample);
}
// The licence notices on mock data; assets/licences.json is written at build time in Phase 7.
