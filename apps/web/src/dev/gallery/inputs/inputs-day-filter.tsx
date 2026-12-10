"use client";

import { useState } from "react";

import { DayFilter } from "@/components/ui/day-filter";

type Props = {
  label: string;
  text: string;
  previous: string;
  next: string;
  nextReason: string;
};

const TODAY = "2026-11-17";

export function InputsDayFilter(props: Props) {
  const [day, setDay] = useState(TODAY);
  return (
    <DayFilter
      day={day}
      today={TODAY}
      text={props.text}
      chooseLabel={props.text}
      groupLabel={props.label}
      previousLabel={props.previous}
      nextLabel={props.next}
      nextReason={props.nextReason}
      onChange={setDay}
    />
  );
}
// The Inputs board's Day control: the kit's DayFilter standing on the reference day, so Next shows its reason.
