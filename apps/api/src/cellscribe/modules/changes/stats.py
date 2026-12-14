from collections.abc import Sequence
from math import erfc, sqrt


def two_sided(z: float) -> float:
    return min(1.0, erfc(abs(z) / sqrt(2)))


def two_proportion(x_before: float, n_before: float, x_after: float, n_after: float) -> float | None:
    if n_before <= 0 or n_after <= 0:
        return None
    pooled = (x_before + x_after) / (n_before + n_after)
    spread = sqrt(pooled * (1 - pooled) * (1 / n_before + 1 / n_after))
    if spread == 0:
        return 1.0 if x_before / n_before == x_after / n_after else 0.0
    return two_sided((x_after / n_after - x_before / n_before) / spread)


def _midranks(values: Sequence[float]) -> list[float]:
    order = sorted(range(len(values)), key=lambda i: values[i])
    ranks = [0.0] * len(values)
    start = 0
    while start < len(order):
        end = start
        while end + 1 < len(order) and values[order[end + 1]] == values[order[start]]:
            end += 1
        for position in range(start, end + 1):
            ranks[order[position]] = (start + end) / 2 + 1
        start = end + 1
    return ranks


def mann_whitney(before: Sequence[float], after: Sequence[float]) -> float | None:
    n_b, n_a = len(before), len(after)
    if n_b == 0 or n_a == 0:
        return None
    ranks = _midranks([*before, *after])
    u_before = sum(ranks[:n_b]) - n_b * (n_b + 1) / 2
    mean = n_b * n_a / 2
    total = n_b + n_a
    ties = _tie_term([*before, *after])
    variance = n_b * n_a / 12 * ((total + 1) - ties / (total * (total - 1)))
    if variance <= 0:
        return 1.0
    return two_sided((u_before - mean) / sqrt(variance))


def _tie_term(values: Sequence[float]) -> float:
    counts: dict[float, int] = {}
    for each in values:
        counts[each] = counts.get(each, 0) + 1
    return float(sum(c**3 - c for c in counts.values()))


# The two tests of a verdict, in plain code: two-proportion for rates and Mann-Whitney for levels.
