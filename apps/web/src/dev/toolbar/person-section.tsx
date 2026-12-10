"use client";

import { RELEASES } from "@/config/flags";
import { CLOCK_FIXTURE_NAMES } from "@/lib/clock/mocks";
import { MOCK_WORKSPACES } from "@/lib/session/mocks/mock-directory";
import { ROLE_PRESET_NAMES } from "@/lib/session/mocks/role-presets";

import { ChoiceSelect } from "./choice-select";
import { chooseAndReload } from "./toolbar-state";
import { ToolbarSection } from "./toolbar-section";
import { nameOf, type ToolbarWords } from "./toolbar-words";
import { useMockControls } from "./use-mock-controls";

const SYSTEM_CLOCK = "system";

const isRelease = (value: string) => RELEASES.find((each) => each === value);

export function PersonSection({ words }: { words: ToolbarWords }) {
  const { rolePreset, workspaceId, release, clock } = useMockControls();
  const fallbackWorkspace = MOCK_WORKSPACES[0]?.id ?? "";
  return (
    <ToolbarSection legend={words.sections.person}>
      <ChoiceSelect
        label={words.role}
        value={rolePreset}
        options={ROLE_PRESET_NAMES.map((value) => ({
          value,
          label: nameOf(words.roles, value),
        }))}
        onChoose={(value) => chooseAndReload({ rolePreset: value })}
      />
      <ChoiceSelect
        label={words.workspace}
        value={workspaceId ?? fallbackWorkspace}
        options={MOCK_WORKSPACES.map(({ id, name }) => ({
          value: id,
          label: name,
        }))}
        onChoose={(value) => chooseAndReload({ workspaceId: value })}
      />
      <ChoiceSelect
        label={words.release}
        value={release}
        options={RELEASES.map((value) => ({
          value,
          label: nameOf(words.releases, value),
        }))}
        onChoose={(value) => chooseAndReload({ release: isRelease(value) })}
      />
      <ChoiceSelect
        label={words.clock}
        value={clock ?? SYSTEM_CLOCK}
        options={[SYSTEM_CLOCK, ...CLOCK_FIXTURE_NAMES].map((value) => ({
          value,
          label: nameOf(words.clocks, value),
        }))}
        onChoose={(value) =>
          chooseAndReload({ clock: value === SYSTEM_CLOCK ? null : value })
        }
      />
    </ToolbarSection>
  );
}
// The toolbar's person and workspace: role preset, fixture workspace, release and clock; each choice reloads the page.
