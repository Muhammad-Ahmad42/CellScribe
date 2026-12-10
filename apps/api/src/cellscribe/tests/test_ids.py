import pytest

from cellscribe.core.ids import uuid7, uuid7_millis


def test_a_uuid7_has_its_version_and_variant() -> None:
    value = uuid7()
    assert value.version == 7
    assert value.variant == "specified in RFC 4122"


def test_the_timestamp_round_trips() -> None:
    assert uuid7_millis(uuid7(at_ms=1_765_000_000_123)) == 1_765_000_000_123


def test_later_milliseconds_sort_later() -> None:
    earlier = [uuid7(at_ms=1_000 + step) for step in range(50)]
    assert sorted(earlier) == earlier


def test_keys_do_not_repeat() -> None:
    assert len({uuid7(at_ms=5) for _ in range(5_000)}) == 5_000


def test_out_of_range_timestamps_are_refused() -> None:
    with pytest.raises(ValueError, match="out of range"):
        uuid7(at_ms=1 << 48)


def test_other_versions_are_not_read() -> None:
    with pytest.raises(ValueError, match="UUIDv7"):
        uuid7_millis(uuid7().__class__(int=0))


# UUIDv7 made in the application: version, variant, time order, timestamp and randomness.
