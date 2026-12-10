"use client";

import { DropdownMenu } from "radix-ui";

import { Button } from "@/components/ui/button";

type NotificationsHeadProps = {
  title: string;
  markAllLabel: string;
  showMarkAll: boolean;
  onMarkAll: () => void;
};

export function NotificationsHead({
  title,
  markAllLabel,
  showMarkAll,
  onMarkAll,
}: NotificationsHeadProps) {
  return (
    <div className="flex items-center justify-between ps-menu-item-pad pe-1 pt-1 pb-2">
      <span className="text-card-heading">{title}</span>
      {showMarkAll ? (
        <DropdownMenu.Item
          asChild
          onSelect={(event) => {
            event.preventDefault();
            onMarkAll();
          }}
        >
          <Button
            kind="tertiary"
            size="sm"
            className="outline-none data-highlighted:bg-primary-soft"
          >
            {markAllLabel}
          </Button>
        </DropdownMenu.Item>
      ) : null}
    </div>
  );
}
// O3's head: "Notifications" and, while anything is unread, the small tertiary "Mark all read", a menu item that keeps the menu open.
