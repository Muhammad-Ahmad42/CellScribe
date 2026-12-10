import { doc } from "../doc-styles";
import { ApprovalsPage } from "./approvals-page";
import { DesktopRail } from "./desktop-rail";
import { DesktopTopBar } from "./desktop-top-bar";
import { NotificationsMenu } from "./notifications-menu";

export function DesktopFrame() {
  return (
    <div className={`${doc.stage} flex h-(--doc-navigation-desktop-height)`}>
      <DesktopRail />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <DesktopTopBar />
        <ApprovalsPage />
        <NotificationsMenu />
      </div>
    </div>
  );
}
// The Navigation board's desktop stage: the rail, the top bar, the Approvals page and the open notifications menu.
