import { FieldStage } from "./field-stage";
import { LaptopStage } from "./laptop-stage";
import { PhoneStage } from "./phone-stage";
import { TabletStage } from "./tablet-stage";

export function SmallerScreens() {
  return (
    <div className="grid grid-cols-[var(--doc-navigation-col-laptop)_var(--doc-navigation-col-tablet)_var(--doc-navigation-col-phone)_var(--doc-navigation-col-phone)] items-end gap-4">
      <LaptopStage />
      <TabletStage />
      <PhoneStage />
      <FieldStage />
    </div>
  );
}
// The Navigation board's smaller screens: laptop, tablet, phone and field app stages side by side, aligned at the foot.
