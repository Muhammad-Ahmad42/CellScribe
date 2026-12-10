import { readAccessWords } from "@/components/feedback/read-access-words";
import type { AreaId, SettingsGroup } from "@/config/navigation";

import { AreaRedirect } from "./area-redirect";

type AreaLandingProps = { area: AreaId; section?: SettingsGroup };

export async function AreaLanding({ area, section }: AreaLandingProps) {
  const words = await readAccessWords();
  return <AreaRedirect area={area} section={section} words={words} />;
}
// The bare address of an area (06 §3.3): reads the words on the server, then opens the area's first allowed page.
