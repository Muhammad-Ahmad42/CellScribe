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


def build_gateway(settings: ModelSettings, environment: str) -> Gateway:
    if settings.mode != "gemini" and environment == "production":
        raise GatewayRefusedError("production runs only the Gemini adapter")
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


# Builds the adapter the settings name and refuses recorded or scripted mode in production.
