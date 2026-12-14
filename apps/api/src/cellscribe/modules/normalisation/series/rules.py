from dataclasses import dataclass
from datetime import date

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.normalisation.series import texts

MAX_DAYS = 366


@dataclass(frozen=True)
class SeriesQuery:
    cell_id: int
    kpi: str
    first: date
    last: date
    grain: str


def refusal(pointer: str, detail: str, code: str) -> FieldError:
    return FieldError.model_validate({"pointer": pointer, "detail": detail, "code": code})


def check_query(query: SeriesQuery) -> None:
    grain, first, last = query.grain, query.first, query.last
    errors: list[FieldError] = []
    if grain == "hour":
        errors.append(refusal("/grain", texts.NO_HOURS, "grain_not_available"))
    if first > last:
        errors.append(refusal("/from", texts.FIRST_AFTER_LAST, "from_after_to"))
    elif (last - first).days + 1 > MAX_DAYS:
        errors.append(refusal("/to", texts.TOO_LONG, "range_too_long"))
    if errors:
        raise ProblemError(VALIDATION, errors=errors)


def unknown_kpi(code: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[refusal("/kpi", texts.no_such_kpi(code), "unknown_kpi")])


# The series input rules: 422s for a late first day, a range over 366 days, an unknown KPI or the hour grain.
