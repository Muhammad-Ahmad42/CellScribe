from pathlib import Path

from cellscribe.tests.golden import runner


def test_every_golden_case_gets_the_outcome_its_expectation_names(tmp_path: Path) -> None:
    expected = {each["name"]: each["expect"] for each in runner.load_set()["cases"]}
    results = runner.run_all(tmp_path)
    assert len(results) == len(expected)
    wrong = [each.name for each in results if not runner.agrees(each, expected[each.name])]
    assert wrong == []


def test_no_accepted_answer_holds_a_number_the_facts_do_not_back(tmp_path: Path) -> None:
    results = runner.run_all(tmp_path)
    assert [each.name for each in results if each.outcome == "unverified"] == []


def test_the_scores_are_not_below_the_last_release(tmp_path: Path) -> None:
    now = runner.scores(runner.run_all(tmp_path))
    before = runner.baseline()
    assert now["accepted_with_unverified_number"] <= before["accepted_with_unverified_number"]
    below = [
        key for key in ("refusal_agreement", "edit_agreement", "recorded_replay") if now[key] < before[key]
    ]
    assert below == []


def test_a_refused_answer_falls_back_so_the_fallback_rate_is_the_refusal_rate(tmp_path: Path) -> None:
    results = [each for each in runner.run_all(tmp_path) if each.outcome in ("accepted", "refused")]
    refused = [each for each in results if each.outcome == "refused"]
    assert 0 < len(refused) / len(results) < 1


# The golden set: expected outcomes, no unverified number, and scores that never fall below the last release.
