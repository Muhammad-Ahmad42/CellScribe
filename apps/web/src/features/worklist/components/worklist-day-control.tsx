"use client";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { IconButton } from "@/components/ui/icon-button";
import {
  calendarGlyph,
  checkGlyph,
  chevronLeftGlyph,
  chevronRightGlyph,
} from "@/components/ui/icons";
import { Icon } from "@/components/ui/icon";
import { formatDayWithYear } from "@/lib/format";

import { fillWords } from "../lib/format-figures";
import type { WorklistPageWords } from "../lib/worklist-page-words";

type WorklistDayControlProps = {
  day: string;
  days: readonly string[];
  words: WorklistPageWords;
  onDay: (day: string | null) => void;
};

export function WorklistDayControl(props: WorklistDayControlProps) {
  const { day, days, words, onDay } = props;
  const { own } = words;
  const at = days.indexOf(day);
  const pick = (next: string | undefined) =>
    next && onDay(next === days[0] ? null : next);
  const text = formatDayWithYear(day);
  return (
    <div
      role="group"
      aria-label={own.dayGroup}
      className="flex items-center gap-mark-row max-tablet:w-full max-tablet:justify-between"
    >
      <IconButton
        size="sm"
        outline
        icon={chevronLeftGlyph}
        label={own.previousDay}
        disabled={at >= days.length - 1}
        onClick={() => pick(days[at + 1])}
      />
      <Menu
        label={own.daysMenu}
        align="end"
        trigger={
          <Button
            size="sm"
            icon={calendarGlyph}
            aria-label={fillWords(own.chooseDay, { day: text })}
          >
            {text}
          </Button>
        }
      >
        {days.map((item) => (
          <MenuItem
            key={item}
            trailing={
              item === day ? <Icon glyph={checkGlyph} size="sm" /> : undefined
            }
            onSelect={() => pick(item)}
          >
            {formatDayWithYear(item)}
          </MenuItem>
        ))}
      </Menu>
      <ActionButton
        size="sm"
        kind="secondary"
        allowed={at > 0}
        reason={own.latestDay}
        aria-label={own.nextDay}
        icon={chevronRightGlyph}
        onClick={() => pick(days[at - 1])}
      />
    </div>
  );
}
// D2's Day control (D2 §4, §7): Previous day, the day opening the analysed days' menu, and Next day, disabled on the latest day.
