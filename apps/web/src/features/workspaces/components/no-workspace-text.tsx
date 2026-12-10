import type { WorkspaceSwitcherWords } from "../lib/switcher-words";

type NoWorkspaceTextProps = {
  words: WorkspaceSwitcherWords;
  admin: boolean;
};

export function NoWorkspaceText({ words, admin }: NoWorkspaceTextProps) {
  return (
    <div className="flex flex-col gap-stack-text px-menu-item-pad pt-2 pb-1">
      <span className="text-card-heading">{words.empty.title}</span>
      <span className="text-secondary text-text-muted">
        {admin ? words.empty.admin : words.empty.member}
      </span>
    </div>
  );
}
// The words of O1's empty form: the title, then the admin's line or the ask-your-admin line.
