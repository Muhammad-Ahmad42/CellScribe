import os
import re
from collections.abc import Mapping
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import Field

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import UNAVAILABLE, ProblemError, ProblemType
from cellscribe.core.releases import FlagName
from cellscribe.modules.admin.schemas import ContractModel

SEMVER = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+$")
VERSION_VARIABLE = "CELLSCRIBE_VERSION"
MODE_VARIABLE = "CELLSCRIBE_DEPLOYMENT_MODE"
MODEL_VARIABLE = "CELLSCRIBE_MODEL_PRIMARY"
RUNTIME_VARIABLE = "CELLSCRIBE_MODEL_RUNTIME"
MODEL_NOT_SET_UP = ProblemType(
    "/problems/self-hosted-model-not-set-up", "No self-hosted model is set up", 503
)


class DeploymentModel(ContractModel):
    name: str = Field(min_length=1)
    runtime: Literal["ollama", "vllm"]


class DeploymentUpdate(ContractModel):
    version: str = Field(pattern=r"^[0-9]+\.[0-9]+\.[0-9]+$")
    released_at: datetime


class Deployment(ContractModel):
    version: str = Field(pattern=r"^[0-9]+\.[0-9]+\.[0-9]+$")
    mode: Literal["connected", "air_gapped"]
    model: DeploymentModel
    updates: list[DeploymentUpdate]
    checked_at: datetime | None
    stale: bool


def read_deployment(environ: Mapping[str, str] | None = None) -> Deployment:
    source = os.environ if environ is None else environ
    version = source.get(VERSION_VARIABLE, "").strip()
    name = source.get(MODEL_VARIABLE, "").strip()
    runtime = source.get(RUNTIME_VARIABLE, "").strip()
    if not SEMVER.fullmatch(version):
        raise ProblemError(UNAVAILABLE, "The install's version is not set.", headers={"Retry-After": "30"})
    if not name or runtime not in ("ollama", "vllm"):
        raise ProblemError(MODEL_NOT_SET_UP)
    air_gapped = source.get(MODE_VARIABLE, "").strip() == "air_gapped"
    return Deployment(
        version=version,
        mode="air_gapped" if air_gapped else "connected",
        model=DeploymentModel(name=name, runtime="vllm" if runtime == "vllm" else "ollama"),
        updates=[],
        checked_at=None,
        stale=not air_gapped,
    )


router = APIRouter(prefix="/v1/organisations/{organisationId}", tags=["organisations"])
Read = Annotated[
    OrganisationContext,
    Depends(require_organisation(Capability.DEPLOYMENTS_READ, release=FlagName.SELF_HOSTED)),
]


@router.get(
    "/deployment",
    operation_id="getDeployment",
    response_model=Deployment,
    summary="Get the self-hosted install's version and model (V1)",
    description=(
        "Read only; nothing is installed from the web. The version, mode and model come from the install's "
        "settings and no update feed is read yet, so a connected install reports stale. Needs "
        "deployments.read. Flag self_hosted."
    ),
)
async def get_deployment(context: Read) -> Deployment:
    return read_deployment()


# J17's read: the install's version, mode and on-site model from its settings; 503 while no model is set up.
