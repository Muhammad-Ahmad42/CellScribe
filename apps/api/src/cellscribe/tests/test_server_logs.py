import asyncio
import os
import socket
import sys
from asyncio.subprocess import PIPE, STDOUT
from pathlib import Path

import httpx2

from cellscribe.tests.server_probe import MARKER, ROOT_VARIABLE

SOURCE = Path(__file__).resolve().parents[2]
FACTORY = "cellscribe.tests.server_probe:make"
Answers = dict[str, httpx2.Response]


def _free_port() -> int:
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return int(probe.getsockname()[1])


async def _wait_ready(client: httpx2.AsyncClient) -> None:
    for _ in range(300):
        try:
            if (await client.get("/healthz")).status_code == 200:
                return
        except httpx2.TransportError:
            await asyncio.sleep(0.05)
    raise TimeoutError


async def _calls(client: httpx2.AsyncClient) -> Answers:
    await _wait_ready(client)
    link = (await client.get("/probe/link")).json()["path"]
    paths = {"boom": "/probe/boom", "bad": "/probe/bad-response", "link": link}
    return {name: await client.get(path) for name, path in paths.items()}


async def _serve(root: Path) -> tuple[Answers, str]:
    port = _free_port()
    process = await asyncio.create_subprocess_exec(
        *(sys.executable, "-m", "uvicorn", "--factory", FACTORY, "--app-dir", str(SOURCE)),
        *("--host", "127.0.0.1", "--port", str(port), "--no-server-header", "--no-proxy-headers"),
        env={**os.environ, ROOT_VARIABLE: str(root)},
        stdout=PIPE,
        stderr=STDOUT,
    )
    try:
        async with httpx2.AsyncClient(base_url=f"http://127.0.0.1:{port}", timeout=5) as client:
            answers = await _calls(client)
    finally:
        if process.returncode is None:
            process.terminate()
        output, _ = await asyncio.wait_for(process.communicate(), 20)
    return answers, output.decode(errors="replace")


def test_uvicorn_never_logs_exception_text_tracebacks_or_link_queries(tmp_path: Path) -> None:
    answers, output = asyncio.run(_serve(tmp_path))
    for name in ("boom", "bad"):
        assert answers[name].status_code == 500
        assert answers[name].json()["trace_id"] in output
    assert answers["link"].status_code == 200
    assert "/signed-files" in output
    signature = str(answers["link"].url.params["sig"])
    for leaked in (MARKER, "alice@example.com", "Traceback", "sig=", "expires=", signature):
        assert leaked not in output


# M2 and L6: Uvicorn run as a subprocess logs no exception text, no traceback and no signed-link query.
