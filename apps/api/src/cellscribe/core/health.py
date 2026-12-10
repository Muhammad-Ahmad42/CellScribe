from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class Health(BaseModel):
    status: Literal["ok"] = "ok"


@router.get(
    "/healthz",
    summary="Liveness",
    description="Answers while the process can serve requests. It checks no database or other service.",
    include_in_schema=False,
)
async def liveness() -> Health:
    return Health()


# The liveness endpoint that the proxy and container checks call; it sits outside /v1 and the contract.
