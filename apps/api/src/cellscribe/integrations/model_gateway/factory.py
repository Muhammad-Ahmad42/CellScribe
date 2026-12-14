from collections.abc import Mapping
from pathlib import Path

from cellscribe.core.config import ENVIRONMENT_VARIABLE
from cellscribe.integrations.model_gateway.gemini import GeminiGateway
from cellscribe.integrations.model_gateway.recorded import RecordedGateway
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, load_model_settings
from cellscribe.integrations.model_gateway.types import DEFAULT_EMBEDDING_MODEL, Gateway


class GatewayRefusedError(RuntimeError):
    pass


def refuse_unsafe_production(settings: ModelSettings) -> None:
    if settings.mode != "gemini":
        raise GatewayRefusedError("production runs only the Gemini adapter")
    if not settings.training_excluded:
        raise GatewayRefusedError("production needs a model whose inputs are excluded from training")
    if not settings.regions:
        raise GatewayRefusedError("production needs the regions the model serves")
    if settings.daily_budget is None or settings.daily_budget <= 0:
        raise GatewayRefusedError("production needs a platform daily budget")


def serves_region(regions: tuple[str, ...], data_region: str | None) -> bool:
    return data_region is not None and data_region.strip().lower() in regions


def build_gateway(settings: ModelSettings, environment: str) -> Gateway:
    if environment == "production":
        refuse_unsafe_production(settings)
    if settings.mode == "gemini":
        if not settings.api_key:
            raise GatewayRefusedError("the Gemini adapter needs an API key")
        return GeminiGateway(
            settings.primary,
            settings.api_key,
            embedding_model=settings.embedding or DEFAULT_EMBEDDING_MODEL,
        )
    if settings.mode == "recorded":
        if not settings.recordings:
            raise GatewayRefusedError("recorded mode needs a recordings path")
        return RecordedGateway(Path(settings.recordings), settings.primary)
    return ScriptedGateway([], settings.primary)


def load_gateway(environ: Mapping[str, str]) -> Gateway:
    return build_gateway(load_model_settings(environ), environ.get(ENVIRONMENT_VARIABLE, ""))


# Builds the adapter the settings name; production refuses other modes, a training-open key and no budget.
