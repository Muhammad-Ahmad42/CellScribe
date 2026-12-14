from datetime import UTC, date, datetime, timedelta

import pytest

from cellscribe.seed.clock import shift_for
from cellscribe.seed.command import SeedRefusedError, check_environment, parse
from cellscribe.seed.job_rows import failure_text
from cellscribe.seed.load_rows import load_values
from cellscribe.seed.records import SEED_FILE, read_seed

CLOCK = datetime(2026, 11, 18, 5, 40, tzinfo=UTC)


def test_the_shift_is_now_minus_the_fixtures_clock_and_literal_is_none() -> None:
    now = CLOCK + timedelta(days=30, minutes=3)
    assert shift_for(CLOCK, now).at(CLOCK) == now
    assert shift_for(CLOCK, now, literal=True).at(CLOCK) == CLOCK


@pytest.mark.parametrize("environment", [None, "production", "staging", ""])
def test_the_loader_refuses_every_environment_but_development_and_test(environment: str | None) -> None:
    environ = {} if environment is None else {"CELLSCRIBE_ENVIRONMENT": environment}
    with pytest.raises(SeedRefusedError):
        check_environment(environ)


@pytest.mark.parametrize("environment", ["development", "test"])
def test_the_loader_accepts_development_and_test(environment: str) -> None:
    check_environment({"CELLSCRIBE_ENVIRONMENT": environment})


def test_the_failure_text_pads_the_trace_to_the_length_the_api_reads() -> None:
    assert failure_text("7f3a91c2") == f"step_error trace=7f3a91c2{'0' * 24} error=seed"
    assert failure_text(None) is None
    assert failure_text("not hex") is None


def test_the_seed_file_parses_and_its_ids_are_the_fixtures() -> None:
    data = read_seed(SEED_FILE)
    assert data.clock == CLOCK
    assert {job.id for job in data.jobs} == {1838, 1841, 1842, 1843, 1847, 1848, 1849, 1850}
    assert all(person.email.endswith("@example.com") for person in data.people)


def test_days_move_by_the_whole_days_between_the_clock_and_now() -> None:
    now = CLOCK + timedelta(days=30, hours=20)
    assert shift_for(CLOCK, now).on(date(2026, 11, 17)) == date(2026, 12, 18)
    assert shift_for(CLOCK, now, literal=True).on(date(2026, 11, 17)) == date(2026, 11, 17)


def test_the_seed_file_holds_the_catalogue_groups_source_map_and_loads() -> None:
    data = read_seed(SEED_FILE)
    assert (len(data.kpis), len(data.groups), len(data.sources), len(data.column_maps)) == (7, 3, 1, 1)
    assert len(data.loads) == len(data.files) - 1
    assert {load.state for load in data.loads} == {"loaded", "failed"}
    assert all(load.column_map == data.column_maps[0].id for load in data.loads)
    assert {health.day for health in data.source_health} == {
        load.first_day for load in data.loads if load.first_day
    }


def test_a_load_row_moves_its_days_and_times_and_keeps_its_ids() -> None:
    data = read_seed(SEED_FILE)
    load = next(each for each in data.loads if each.first_day is not None)
    first = load.first_day or date.min
    values = load_values(load, shift_for(CLOCK, CLOCK + timedelta(days=2)))
    assert values[0] == load.id
    assert values[2] == load.file
    assert values[7] == first + timedelta(days=2)


def test_the_options_default_to_the_shifted_clock() -> None:
    assert parse([]).literal is False
    assert parse(["--literal"]).literal is True


def test_the_seed_runs_name_known_runs_loads_and_eight_steps_each() -> None:
    data = read_seed(SEED_FILE)
    run_ids = {each.id for each in data.runs}
    load_ids = {each.id for each in data.loads}
    assert all(each.superseded_by is None or each.superseded_by in run_ids for each in data.runs)
    assert all(each.run in run_ids and each.load in load_ids for each in data.run_loads)
    assert len(data.run_steps) == 8 * len(data.runs)
    assert len({(each.run, each.key) for each in data.run_steps}) == len(data.run_steps)


# The seed's pure rules: the clock shift, the environment guard, the failure text and the seed file's shape.
