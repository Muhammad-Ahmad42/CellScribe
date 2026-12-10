"use client";

import Image from "next/image";
import { type HTMLAttributes, useState } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type BrandMarkProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  name: string;
  logoSrc?: string;
};

export function BrandMark({
  name,
  logoSrc,
  className,
  ...rest
}: BrandMarkProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const shown = logoSrc && failed !== logoSrc ? logoSrc : null;
  return (
    <div
      className={mergeClasses("flex min-w-0 items-center gap-3", className)}
      {...rest}
    >
      {shown ? (
        <Image
          src={shown}
          alt=""
          width={0}
          height={0}
          unoptimized
          onError={() => setFailed(shown)}
          className="h-icon-tile w-auto max-w-brand-logo shrink-0 object-contain"
        />
      ) : null}
      <span className="min-w-0 text-card-heading">{name}</span>
    </div>
  );
}
// The BrandMark (P65): the operator's logo at 40 high and its name, or the name alone when no logo is set or it fails to load.
