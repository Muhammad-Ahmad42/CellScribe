import asyncio
from dataclasses import replace
from uuid import UUID

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import person
from cellscribe.tests.integration.event_tools import FAST, SseReader, append, serving, stream_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.tokens import claims, mint, rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()


def member(database: Database, workspace: UUID) -> tuple[UUID, dict[str, str]]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.member(admin, workspace, user)
    return user, {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}


def end_membership(database: Database, workspace: UUID, user: UUID) -> None:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.membership SET ended_at = now() WHERE workspace_id = %s AND user_id = %s",
            (workspace, user),
        )


def test_a_member_streams_live_events_and_others_get_404(database: Database) -> None:
    home, elsewhere = new_workspace(database), new_workspace(database)
    _, headers = member(database, home)

    async def scenario() -> None:
        async with serving(stream_app(database, KEY)) as client:
            assert (
                await client.get(f"/v1/workspaces/{elsewhere}/events", headers=headers)
            ).status_code == 404
            async with client.stream("GET", f"/v1/workspaces/{home}/events", headers=headers) as response:
                assert response.status_code == 200
                assert response.headers["content-type"].startswith("text/event-stream")
                assert response.headers["cache-control"] == "no-store"
                assert response.headers["x-accel-buffering"] == "no"
                reader = SseReader(response)
                await asyncio.sleep(0.4)
                await append(database, elsewhere, "foreign")
                await append(database, home, "1838")
                found = await reader.next()
                assert found is not None
                assert found.data == {
                    "type": "job.progress",
                    "resource_type": "job",
                    "resource_id": "1838",
                    "version": None,
                }
                assert found.id is not None
                assert found.id.count(":") == 1
                assert reader.comments >= 1

    asyncio.run(scenario())


def test_a_last_event_id_replays_inside_the_window_and_resets_outside(database: Database) -> None:
    workspace = new_workspace(database)
    _, headers = member(database, workspace)
    url = f"/v1/workspaces/{workspace}/events"

    async def scenario() -> None:
        async with serving(stream_app(database, KEY)) as client:
            async with client.stream("GET", url, headers=headers) as response:
                reader = SseReader(response)
                await asyncio.sleep(0.4)
                await append(database, workspace, "first")
                first = await reader.next()
            assert first is not None
            await append(database, workspace, "second")
            await append(database, workspace, "third")
            again = {**headers, "Last-Event-ID": str(first.id)}
            async with client.stream("GET", url, headers=again) as response:
                reader = SseReader(response)
                replayed = [await reader.next(), await reader.next()]
            assert [found.data["resource_id"] for found in replayed if found] == ["second", "third"]
            by_query = {"last_event_id": "99999999:1"}
            async with client.stream("GET", url, headers=headers, params=by_query) as response:
                reset = await SseReader(response).next()
            assert reset is not None
            assert (reset.id, reset.data["type"]) == ("", "reset")

    asyncio.run(scenario())


def test_a_cursor_older_than_the_window_gets_reset(database: Database) -> None:
    workspace = new_workspace(database)
    _, headers = member(database, workspace)
    url = f"/v1/workspaces/{workspace}/events"

    async def scenario() -> None:
        async with serving(stream_app(database, KEY, replace(FAST, replay_window_seconds=1))) as client:
            async with client.stream("GET", url, headers=headers) as response:
                reader = SseReader(response)
                await asyncio.sleep(0.4)
                await append(database, workspace, "seen")
                seen = await reader.next()
            assert seen is not None
            await append(database, workspace, "missed")
            await asyncio.sleep(1.5)
            again = {**headers, "Last-Event-ID": str(seen.id)}
            async with client.stream("GET", url, headers=again) as response:
                found = await SseReader(response).next()
            assert found is not None
            assert found.data["type"] == "reset"

    asyncio.run(scenario())


def test_the_stream_closes_when_the_membership_ends(database: Database) -> None:
    workspace = new_workspace(database)
    user, headers = member(database, workspace)
    url = f"/v1/workspaces/{workspace}/events"

    async def scenario() -> None:
        async with serving(stream_app(database, KEY)) as client:
            async with client.stream("GET", url, headers=headers) as response:
                reader = SseReader(response)
                await asyncio.sleep(0.4)
                end_membership(database, workspace, user)
                await append(database, workspace, str(user), kind="membership")
                assert await reader.next() is None
            assert (await client.get(url, headers=headers)).status_code == 404

    asyncio.run(scenario())


def test_the_periodic_check_closes_a_stream_with_no_events(database: Database) -> None:
    workspace = new_workspace(database)
    user, headers = member(database, workspace)
    timing = replace(FAST, membership_check_seconds=0.3)

    async def scenario() -> None:
        async with serving(stream_app(database, KEY, timing)) as client:
            url = f"/v1/workspaces/{workspace}/events"
            async with client.stream("GET", url, headers=headers) as response:
                reader = SseReader(response)
                end_membership(database, workspace, user)
                assert await reader.next() is None

    asyncio.run(scenario())


def test_open_streams_are_limited_per_person(database: Database) -> None:
    workspace = new_workspace(database)
    _, headers = member(database, workspace)
    url = f"/v1/workspaces/{workspace}/events"

    async def scenario() -> None:
        async with serving(stream_app(database, KEY, replace(FAST, streams_per_user=1))) as client:
            async with client.stream("GET", url, headers=headers) as response:
                assert response.status_code == 200
                refused = await client.get(url, headers=headers)
                assert (refused.status_code, refused.headers["retry-after"]) == (429, "30")
            await asyncio.sleep(0.3)
            async with client.stream("GET", url, headers=headers) as response:
                assert response.status_code == 200

    asyncio.run(scenario())


# The live stream over HTTP: 404 for others, framing, headers, replay or reset, closing, the per-person limit.
