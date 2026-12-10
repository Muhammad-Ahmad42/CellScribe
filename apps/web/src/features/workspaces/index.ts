export { WorkspaceSwitcherSlot } from "@/features/workspaces/components/workspace-switcher-slot";
export type { WorkspaceSwitcherProps } from "@/features/workspaces/components/workspace-switcher";
export {
  type ReadWord,
  type WorkspaceSwitcherWords,
  workspaceSwitcherWords,
} from "@/features/workspaces/lib/switcher-words";
export { WelcomeCardChunk as WelcomeCard } from "@/features/workspaces/components/welcome-card-chunk";
export { OrganisationDetailsChunk as OrganisationDetails } from "@/features/workspaces/components/organisation-details-chunk";
export { CreateWorkspaceChunk as CreateWorkspace } from "@/features/workspaces/components/create-workspace-chunk";
export { ChooseWorkspaceChunk as ChooseWorkspace } from "@/features/workspaces/components/choose-workspace-chunk";
export { SetupScope } from "@/features/workspaces/components/setup-scope";
export {
  chooseWords,
  commonWords,
  welcomeWords,
} from "@/features/workspaces/lib/setup-words";
export { organisationWords } from "@/features/workspaces/lib/organisation-words";
export { workspaceFormWords } from "@/features/workspaces/lib/workspace-form-words";
export { SetupChecklistChunk as SetupChecklist } from "@/features/workspaces/components/setup-checklist-chunk";
export { SetupCompleteChunk as SetupComplete } from "@/features/workspaces/components/setup-complete-chunk";
export { setupChecklistWords } from "@/features/workspaces/lib/setup-checklist-words";
export { WorkspacesPageChunk as OrganisationWorkspaces } from "@/features/workspaces/components/workspaces-page-chunk";
export { organisationWorkspacesWords } from "@/features/workspaces/lib/organisation-workspaces-words";
export { WorkspaceAccessChunk as WorkspaceAccess } from "@/features/workspaces/components/workspace-access-chunk";
export { workspaceAccessWords } from "@/features/workspaces/lib/workspace-access-words";
// The public entry of the workspaces feature: O1 as a slot, the setup pages B1 to B5 and B7 as chunks, and the builders of their words.
