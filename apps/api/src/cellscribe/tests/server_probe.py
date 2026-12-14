import os
from pathlib import Path
from uuid import UUID

from fastapi import FastAPI
from pydantic import BaseModel

from cellscribe.core.config import Settings
from cellscribe.integrations.storage.keys import workspace_key
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.main import create_app

MARKER = "MARKER-TENANT-TEXT"
ROOT_VARIABLE = "CELLSCRIBE_PROBE_ROOT"
SIGNER = LinkSigner(b"s" * 32)
KEY = workspace_key(UUID("0190f0f0-0000-7000-8000-000000000001"), "q3-report.pdf")


class Counted(BaseModel):
    count: int


def make() -> FastAPI:
    storage = LocalStorage(Path(os.environ[ROOT_VARIABLE]))
    target = storage.path_for(KEY)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(b"%PDF")
    settings = Settings(environment="test", trusted_forwarders=())
    app = create_app(settings, storage=lambda: StorageRuntime(storage, SIGNER))

    @app.get("/probe/boom")
    async def boom() -> None:
        raise ValueError(f"{MARKER} customer alice@example.com cell LON-0042")

    @app.get("/probe/bad-response", response_model=Counted)
    async def bad_response() -> dict[str, str]:
        return {"count": f"{MARKER}-IN-RESPONSE"}

    @app.get("/probe/link")
    async def link() -> dict[str, str]:
        return {"path": SIGNER.sign(KEY, KEY.workspace_id).path()}

    return app


# A probe app for the Uvicorn log test: a route that raises, one with a bad answer and one signed link.
