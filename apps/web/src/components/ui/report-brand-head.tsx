import { BrandMark } from "@/components/ui/brand-mark";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

type ReportBrandHeadProps = {
  name: string;
  logoSrc?: string;
  clock: ZoneClock;
  times: string;
};

export function ReportBrandHead({
  name,
  logoSrc,
  clock,
  times,
}: ReportBrandHeadProps) {
  const hint = fillTemplate(times, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now),
  });
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
      <div className="flex min-w-0 flex-col gap-stack-tight">
        <BrandMark name={name} logoSrc={logoSrc} />
        <p className="text-meta text-text-muted">{hint}</p>
      </div>
    </div>
  );
}
// A report's brand head (G2 §4.1, J20 §4; P39): the operator's logo and name, and the zone its times are shown in, on G2 and J20.
