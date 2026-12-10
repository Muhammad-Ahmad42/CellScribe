import {
  activityGlyph,
  arrowLeftRightGlyph,
  bookOpenGlyph,
  calendarClockGlyph,
  fileTextGlyph,
  type Glyph,
  houseGlyph,
  layoutGridGlyph,
  listGlyph,
  mailGlyph,
  mapPinGlyph,
  messageSquareGlyph,
  slidersHorizontalGlyph,
  squareCheckGlyph,
  usersGlyph,
} from "@/components/ui/icons";
import type { RailIcon } from "@/config/navigation";

export const RAIL_GLYPHS: Readonly<Record<RailIcon, Glyph>> = {
  house: houseGlyph,
  list: listGlyph,
  "layout-grid": layoutGridGlyph,
  activity: activityGlyph,
  "square-check": squareCheckGlyph,
  mail: mailGlyph,
  "file-text": fileTextGlyph,
  "arrow-left-right": arrowLeftRightGlyph,
  "message-square": messageSquareGlyph,
  "book-open": bookOpenGlyph,
  "map-pin": mapPinGlyph,
  "calendar-clock": calendarClockGlyph,
  users: usersGlyph,
  "sliders-horizontal": slidersHorizontalGlyph,
};
// The icon of each rail area (C1 §4.1): the navigation config names it, the frame draws it.
