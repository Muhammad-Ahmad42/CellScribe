from collections.abc import Mapping

from fastapi import Request
from fastapi.responses import JSONResponse

from cellscribe.core.http_hardening import HARDENING_HEADERS, trace_id_for
from cellscribe.core.problems import PROBLEM_MEDIA_TYPE, Problem, ProblemType

MAX_FILE_BYTES = 50_000_000
MAX_FILES = 10
CSV_TYPE = "text/csv"
XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
FILE_TOO_LARGE = ProblemType("/problems/file-too-large", "Too large", 413)
UNSUPPORTED_TYPE = ProblemType("/problems/unsupported-file-type", "Wrong type", 415)
DUPLICATE_FILE = ProblemType("/problems/duplicate-file", "Already loaded", 409)
LIMITS = {"media_types": [CSV_TYPE, XLSX_TYPE], "max_bytes": MAX_FILE_BYTES, "max_files": MAX_FILES}
TOO_LARGE_DETAIL = "Larger than the 50 MB limit."
WRONG_TYPE_DETAIL = "Use a CSV or XLSX file."


class UploadProblemError(Exception):
    def __init__(self, kind: ProblemType, detail: str, extra: Mapping[str, object]) -> None:
        super().__init__(kind.title)
        self.kind = kind
        self.detail = detail
        self.extra = dict(extra)


def too_large() -> UploadProblemError:
    return UploadProblemError(FILE_TOO_LARGE, TOO_LARGE_DETAIL, {"limits": LIMITS})


def wrong_type() -> UploadProblemError:
    return UploadProblemError(UNSUPPORTED_TYPE, WRONG_TYPE_DETAIL, {"limits": LIMITS})


def upload_problem_response(request: Request, error: UploadProblemError) -> JSONResponse:
    problem = Problem(
        type=error.kind.uri,
        title=error.kind.title,
        status=error.kind.status,
        detail=error.detail,
        instance=request.url.path,
        trace_id=trace_id_for(request),
    )
    body = {**problem.model_dump(mode="json", exclude_none=True), **error.extra}
    return JSONResponse(
        body, status_code=error.kind.status, headers=HARDENING_HEADERS, media_type=PROBLEM_MEDIA_TYPE
    )


# The upload's own problems, which carry limits or the earlier file beside the common fields.
