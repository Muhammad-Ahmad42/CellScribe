from collections.abc import Sequence

from cellscribe.modules.changes.schemas import Verdict
from cellscribe.modules.changes.verification_schemas import (
    Confidence,
    VerificationCounts,
    VerificationKpi,
)

WORSE = ("worse_within_tolerance", "worse_beyond_tolerance")
HIGH = 80
MEDIUM = 50


def verdict_of(kpis: Sequence[VerificationKpi]) -> Verdict:
    targets = [each for each in kpis if each.role == "target"]
    judged = targets or list(kpis)
    if not judged or all(each.result == "not_enough_data" for each in judged):
        return "not_enough_data"
    if any(each.result == "worse_beyond_tolerance" for each in kpis if each.role == "guard"):
        return "fail"
    if targets:
        return "pass" if all(each.result == "improved" for each in targets) else "fail"
    return "fail" if any(each.result == "worse_beyond_tolerance" for each in kpis) else "pass"


def counts_of(kpis: Sequence[VerificationKpi]) -> VerificationCounts:
    guards = [each for each in kpis if each.role == "guard"]
    return VerificationCounts(
        kpis=len(kpis),
        kpis_not_enough_data=sum(1 for each in kpis if each.result == "not_enough_data"),
        guards=len(guards),
        guards_within_tolerance=sum(1 for g in guards if g.result in ("improved", "held", WORSE[0])),
        guards_beyond_tolerance=sum(1 for g in guards if g.result == WORSE[1]),
    )


def confidence_of(kpis: Sequence[VerificationKpi], days_with_data: int, days: int) -> Confidence | None:
    if not kpis or days == 0:
        return None
    enough = sum(1 for each in kpis if each.result != "not_enough_data")
    if enough == 0:
        return None
    pct = round(100 * (enough / len(kpis)) * (days_with_data / days))
    word = "High" if pct >= HIGH else "Medium" if pct >= MEDIUM else "Low"
    basis = f"{enough} of {len(kpis)} KPIs had enough samples, over {days_with_data} of {days} days with data"
    return Confidence(pct=pct, word=word, basis=basis)


# The pass rule and the counts of a verdict, computed from the KPI results; the confidence from the data.
