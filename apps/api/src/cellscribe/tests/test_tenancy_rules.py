import asyncio
import re
from pathlib import Path
from typing import cast
from uuid import UUID

import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker

from cellscribe.core.tenancy import open_transaction

PACKAGE = Path(__file__).resolve().parents[1]
SETTER = PACKAGE / "core" / "tenancy.py"
MIGRATIONS = PACKAGE / "migrations"


def _sources(root: Path) -> list[Path]:
    return [path for path in root.rglob("*.py") if "tests" not in path.relative_to(PACKAGE).parts]


def test_only_the_tenancy_module_sets_the_app_settings() -> None:
    pattern = re.compile(r"set_config\(\s*'app\.")
    found = [path for path in _sources(PACKAGE) if pattern.search(path.read_text(encoding="utf-8"))]
    assert found == [SETTER]


def test_no_code_sets_an_app_setting_with_set() -> None:
    pattern = re.compile(r"\bSET\s+(?:LOCAL\s+|SESSION\s+)?app\.", re.IGNORECASE)
    found = [path for path in _sources(PACKAGE) if pattern.search(path.read_text(encoding="utf-8"))]
    assert found == []


def test_no_migration_names_a_password_or_a_login() -> None:
    pattern = re.compile(r"\b(PASSWORD|LOGIN|CREATE ROLE)\b")
    found = [path.name for path in _sources(MIGRATIONS) if pattern.search(path.read_text(encoding="utf-8"))]
    assert found == []


def test_settings_take_parsed_uuids_only() -> None:
    async def scenario() -> None:
        async with open_transaction(async_sessionmaker(), workspace_id=cast(UUID, "ws-1"), user_id=None):
            pass

    with pytest.raises(TypeError, match="parsed UUIDs"):
        asyncio.run(scenario())


# Tenancy rules in code: one setter, UUIDs only, and migrations that never carry a password or login.
