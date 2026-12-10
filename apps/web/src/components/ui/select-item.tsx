import { Select } from "radix-ui";

import { menuItemStyles } from "@/components/overlays/menu-panel";
import { checkGlyph } from "@/components/ui/icons";

import { Icon } from "./icon";

export function SelectItem({ value, label }: { value: string; label: string }) {
  return (
    <Select.Item
      value={value}
      className={menuItemStyles({
        className:
          "shrink-0 justify-between focus-visible:-outline-offset-(--focus-ring-width) pointer-coarse:h-control-touch",
      })}
    >
      <span className="min-w-0 truncate">
        <Select.ItemText>{label}</Select.ItemText>
      </span>
      <Select.ItemIndicator>
        <Icon glyph={checkGlyph} className="text-primary-text" />
      </Select.ItemIndicator>
    </Select.Item>
  );
}
// An option of the Select list, drawn as a menu item (cs-menu-item).
