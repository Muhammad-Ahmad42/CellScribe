from datetime import datetime, timedelta


def differences(live: object, expected: object, path: str = "") -> list[str]:
    if isinstance(live, dict) and isinstance(expected, dict):
        found: list[str] = []
        for key in sorted(set(live) | set(expected)):
            if key not in live or key not in expected:
                found.append(f"{path}/{key}: only in {'expected' if key not in live else 'live'}")
            else:
                found += differences(live[key], expected[key], f"{path}/{key}")
        return found
    if isinstance(live, list) and isinstance(expected, list):
        if len(live) != len(expected):
            return [f"{path}: {len(live)} live, {len(expected)} expected"]
        return [
            line
            for i, pair in enumerate(zip(live, expected, strict=True))
            for line in differences(*pair, f"{path}[{i}]")
        ]
    return [] if live == expected else [f"{path}: {live!r} live, {expected!r} expected"]


def same_time(live: str, expected: str, offset: timedelta, tolerance: timedelta) -> bool:
    moved = datetime.fromisoformat(expected) + offset
    return abs(datetime.fromisoformat(live) - moved) <= tolerance


# Walks two JSON values and names every path where they differ, and compares a time after the seed's shift.
