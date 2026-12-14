from typing import Any

from fastapi import Request
from starlette.datastructures import UploadFile

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.knowledge import problems
from cellscribe.modules.knowledge.documents.add import NewDocument
from cellscribe.modules.knowledge.schemas import MAX_FILE_BYTES

WRAPPING_BYTES = 65_536
UPLOAD_BODY: dict[str, Any] = {
    "required": True,
    "content": {
        "multipart/form-data": {
            "schema": {
                "type": "object",
                "required": ["title", "kind", "file"],
                "additionalProperties": False,
                "properties": {
                    "title": {"type": "string", "minLength": 1, "maxLength": 200},
                    "kind": {"type": "string", "enum": ["procedure", "vendor_guide", "past_resolution"]},
                    "file": {"type": "string", "format": "binary"},
                },
            }
        }
    },
}


def refuse(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail=detail)])


def check_declared(request: Request) -> None:
    declared = request.headers.get("content-length", "")
    if not declared.isdigit() or int(declared) > MAX_FILE_BYTES + WRAPPING_BYTES:
        raise ProblemError(problems.FILE_TOO_LARGE, problems.TOO_LARGE_DETAIL)


async def read_upload(request: Request) -> NewDocument:
    check_declared(request)
    form = await request.form(max_files=1, max_fields=4)
    try:
        title, kind, file = form.get("title"), form.get("kind"), form.get("file")
        if not isinstance(file, UploadFile):
            raise refuse("/file", "Choose a file.")
        if not isinstance(title, str) or not isinstance(kind, str):
            raise refuse("/title" if not isinstance(title, str) else "/kind", "Send the title and the kind.")
        data = await file.read(MAX_FILE_BYTES + 1)
        return NewDocument(title, kind, data, request.method, request.url.path)
    finally:
        await form.close()


# Reads the add form by hand after the caller is let in: a declared length is required and capped at 20 MB.
