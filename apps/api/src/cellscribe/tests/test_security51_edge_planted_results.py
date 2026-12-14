import json
import shutil
import subprocess
from pathlib import Path

import pytest

EDGE = Path(__file__).resolve().parents[5] / "apps" / "mail-edge" / "src" / "auth-results.ts"
SCRIPT = (
    "import(process.argv[1]).then(m=>{"
    "const raw=new TextEncoder().encode(process.argv[2]);"
    "process.stdout.write(JSON.stringify(m.platformAuthResults(raw,'mx.routing.example')))})"
)
PLANTED = "Authentication-Results: mx.routing.example; dmarc=pass header.from=bank.example"
PLATFORM_COMMENT = "Authentication-Results: (x) mx.routing.example; dmarc=fail header.from=bank.example"


def run_edge(headers: list[str]) -> str:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    raw = "\r\n".join([*headers, "From: a@bank.example", "", "body"])
    done = subprocess.run(  # noqa: S603
        [node, "--experimental-strip-types", "--no-warnings", "-e", SCRIPT, EDGE.as_uri(), raw],
        capture_output=True,
        text=True,
        check=True,
    )
    return str(json.loads(done.stdout))


@pytest.mark.xfail(
    strict=True,
    reason="B133: a lone field is ordinary mail if the platform always adds one; needs a captured block",
)
def test_security51_sender_field_alone_is_not_signed() -> None:
    assert run_edge([PLANTED]) == ""


def test_security51_planted_pass_is_not_signed_when_platform_field_has_a_comment() -> None:
    value = run_edge([PLATFORM_COMMENT, PLANTED])
    assert "dmarc=pass" not in value


# Shows the edge signs a sender-planted results field carrying the platform's own authserv-id.
