import asyncio
from datetime import UTC, date, datetime
from types import SimpleNamespace
from typing import Any, cast

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import ProblemError
from cellscribe.modules.agent import reply_edit, settings
from cellscribe.modules.agent.reply_repository import DraftRow
from cellscribe.modules.delivery.packs.calc import KpiRule, judge
from cellscribe.modules.delivery.packs.cover import build_cover, check_edit

HIGHER = KpiRule(1, "availability", "Cell availability", "%", "higher", "mean", 99.0)


def _pack() -> dict[str, Any]:
    pack, _ = build_cover([judge(HIGHER, {1: 98.4}, 7, 7)], date(2026, 11, 10), date(2026, 11, 16))
    return pack


def _draft() -> DraftRow:
    return DraftRow(1, "Subject", "Body", "hash", {}, "model", None, datetime.now(UTC), None, [])


async def _found(session: object) -> object:
    return SimpleNamespace(link_allowlist=("docs.example",))


def _checked(body: str) -> tuple[str, dict[str, object]]:
    return asyncio.run(reply_edit._checked(cast(AsyncSession, None), _draft(), body))


def test_a_cover_note_edit_loses_every_link_and_keeps_the_rest() -> None:
    clean, _ = check_edit("Availability was 98.4%. See https://evil.example/x for more.", _pack())
    assert "evil.example" not in clean
    assert clean.startswith("Availability was 98.4%.")


def test_a_cover_note_edit_made_only_of_links_comes_back_empty() -> None:
    clean, _ = check_edit("https://evil.example/a http://other.example/b", _pack())
    assert clean == ""


def test_a_reply_edit_made_only_of_links_is_refused(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "ensure_settings", _found)
    with pytest.raises(ProblemError):
        _checked("https://evil.example/a")


def test_a_reply_edit_drops_links_off_the_allow_list_and_keeps_the_listed_ones(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "ensure_settings", _found)
    written, check = _checked("Read https://docs.example/a and https://evil.example/b now.")
    assert written == "Read https://docs.example/a and now."
    assert check["fallback"] is False


# Unit tests of the link rule on a cover note edit and a reply edit, including an edit made only of links.
