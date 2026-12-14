import asyncio
import json
import sys
from dataclasses import dataclass
from pathlib import Path

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError, ProblemType

CHILD = Path(__file__).with_name("logo_child.py")
CHILD_SECONDS = 10
UNSUPPORTED = ProblemType("/problems/unsupported-file-type", "Wrong type", 415)
REFUSALS = {
    "type": (UNSUPPORTED, "Use a PNG or JPEG file."),
    "dimensions": (VALIDATION, "Use an image from 80 pixels high up to 2,000 by 2,000 pixels."),
    "undecodable": (VALIDATION, "The image could not be read."),
}


@dataclass(frozen=True)
class Logo:
    media_type: str
    width: int
    height: int
    master: bytes
    mail: bytes


def refusal(code: str) -> ProblemError:
    kind, detail = REFUSALS.get(code, REFUSALS["undecodable"])
    return ProblemError(kind, detail, [FieldError(pointer="/logo", detail=detail)])


async def decode_logo(data: bytes) -> Logo:
    child = await asyncio.create_subprocess_exec(
        sys.executable,
        "-I",
        str(CHILD),
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        out, err = await asyncio.wait_for(child.communicate(data), CHILD_SECONDS)
    except TimeoutError as error:
        child.kill()
        await child.wait()
        raise refusal("undecodable") from error
    if child.returncode != 0:
        raise refusal(err.decode("ascii", "replace").strip())
    head, _, rest = out.partition(b"\n")
    found = json.loads(head)
    master, mail = int(found["master"]), int(found["mail"])
    return Logo(
        str(found["media_type"]),
        int(found["width"]),
        int(found["height"]),
        rest[:master],
        rest[master : master + mail],
    )


# Runs the logo decoder in a child python -I with a 10 s limit and maps its refusals to 415 or 422.
