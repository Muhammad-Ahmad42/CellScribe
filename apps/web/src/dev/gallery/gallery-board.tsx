import type { ReactNode } from "react";

import type { Board } from "./board-list";
import { ColourBoard } from "./boards/colour";
import { TypeBoard } from "./boards/type";
import { SpacingShapeAndLayoutBoard } from "./boards/spacing-shape-and-layout";
import { GlassBoard } from "./boards/glass";
import { ButtonsBoard } from "./boards/buttons";
import { InputsBoard } from "./boards/inputs";
import { CardsBoard } from "./boards/cards";
import { TablesBoard } from "./boards/tables";
import { DialogsAndFeedbackBoard } from "./boards/dialogs-and-feedback";
import { NavigationBoard } from "./boards/navigation";

const VIEWS: Record<Board, () => ReactNode> = {
  colour: ColourBoard,
  type: TypeBoard,
  "spacing-shape-and-layout": SpacingShapeAndLayoutBoard,
  glass: GlassBoard,
  buttons: ButtonsBoard,
  inputs: InputsBoard,
  cards: CardsBoard,
  tables: TablesBoard,
  "dialogs-and-feedback": DialogsAndFeedbackBoard,
  navigation: NavigationBoard,
};

type GalleryBoardProps = { board: Board };

export function GalleryBoard({ board }: GalleryBoardProps) {
  const View = VIEWS[board];
  return <View />;
}
// Draws one gallery board by its slug; each board lives in its own file under boards/.
