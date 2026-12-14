import asyncio

from cellscribe.core.composed_parts import Part, compose_part, unavailable


async def _value() -> int:
    return 7


async def _slow() -> int:
    await asyncio.sleep(1)
    return 7


async def _broken() -> int:
    raise LookupError("gone")


def test_a_part_that_answers_in_time_is_ok_with_its_value() -> None:
    part = asyncio.run(compose_part("notes", _value, "a" * 32))
    assert (part.status, part.value, part.trace_id) == ("ok", 7, None)


def test_a_part_over_its_time_is_unavailable_with_the_trace() -> None:
    part = asyncio.run(compose_part("notes", _slow, "b" * 32, seconds=0.05))
    assert (part.status, part.value, part.trace_id) == ("unavailable", None, "b" * 32)


def test_a_part_that_fails_is_unavailable_and_the_read_goes_on() -> None:
    part = asyncio.run(compose_part("notes", _broken, "c" * 32))
    assert (part.status, part.value) == ("unavailable", None)


def test_a_part_not_built_yet_reads_as_unavailable_never_as_zero() -> None:
    part: Part[int] = unavailable("d" * 32)
    assert (part.status, part.value, part.checked_at.tzinfo is not None) == ("unavailable", None, True)


# Unit tests for composed parts: in time, over time, failed, and a part that does not exist yet.
