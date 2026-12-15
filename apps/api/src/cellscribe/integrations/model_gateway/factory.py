from collections.abc import Mapping
from pathlib import Path

from cellscribe.core.config import ENVIRONMENT_VARIABLE
from cellscribe.integrations.model_gateway.gemini import GeminiGateway
from cellscribe.integrations.model_gateway.hosts import is_local_url
from cellscribe.integrations.model_gateway.openai_compatible import Endpoint, OpenAICompatibleGateway
from cellscribe.integrations.model_gateway.recorded import RecordedGateway
from cellscribe.integrations.model_gateway.recording import RecordingGateway
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, load_model_settings
from cellscribe.integrations.model_gateway.types import DEFAULT_EMBEDDING_MODEL, Gateway


class GatewayRefusedError(RuntimeError):
    pass


def refuse_unsafe_production(settings: ModelSettings) -> None:
    if settings.mode not in ("gemini", "openai"):
        raise GatewayRefusedError("production runs only the Gemini or OpenAI-compatible adapter")
    if settings.record:
        raise GatewayRefusedError("production does not record model answers")
    if not settings.training_excluded:
        raise GatewayRefusedError("production needs a model whose inputs are excluded from training")
    if not settings.regions:
        raise GatewayRefusedError("production needs the regions the model serves")
    if settings.daily_budget is None or settings.daily_budget <= 0:
        raise GatewayRefusedError("production needs a platform daily budget")
    if settings.secondary is not None:
        if not settings.secondary_training_excluded:
            raise GatewayRefusedError(
                "production needs a secondary model whose inputs are excluded from training"
            )
        if not settings.secondary_regions:
            raise GatewayRefusedError("production needs the regions the secondary model serves")
    for url in (settings.endpoint, settings.secondary_endpoint):
        if url is not None and not is_local_url(url) and not url.lower().startswith("https://"):
            raise GatewayRefusedError("production reaches hosted endpoints over https only")


def refuse_airgap_breach(settings: ModelSettings) -> None:
    if not settings.airgapped:
        return
    modes = (settings.mode, settings.secondary_mode or settings.mode)
    if "gemini" in modes:
        raise GatewayRefusedError("an air-gapped install runs no hosted adapter")
    urls = [settings.endpoint, settings.secondary_endpoint or settings.endpoint]
    for url in urls:
        if "openai" in modes and (url is None or not is_local_url(url)):
            raise GatewayRefusedError("an air-gapped install reaches local hosts only")


def serves_region(regions: tuple[str, ...], data_region: str | None) -> bool:
    return data_region is not None and data_region.strip().lower() in regions


def hosted(mode: str, model: str, endpoint: str | None, key: str | None, settings: ModelSettings) -> Gateway:
    if mode == "gemini":
        if not key:
            raise GatewayRefusedError("the Gemini adapter needs an API key")
        return GeminiGateway(model, key, embedding_model=settings.embedding or DEFAULT_EMBEDDING_MODEL)
    if not endpoint:
        raise GatewayRefusedError("the OpenAI-compatible adapter needs an endpoint")
    found = Endpoint(endpoint, key, settings.embedding, settings.airgapped)
    return OpenAICompatibleGateway(model, found)


def build_gateway(settings: ModelSettings, environment: str) -> Gateway:
    if environment == "production":
        refuse_unsafe_production(settings)
    refuse_airgap_breach(settings)
    if settings.mode in ("gemini", "openai"):
        built = hosted(settings.mode, settings.primary, settings.endpoint, settings.api_key, settings)
        if settings.record and settings.recordings:
            return RecordingGateway(built, Path(settings.recordings))
        return built
    if settings.mode == "recorded":
        if not settings.recordings:
            raise GatewayRefusedError("recorded mode needs a recordings path")
        return RecordedGateway(Path(settings.recordings), settings.primary)
    return ScriptedGateway([], settings.primary)


def build_secondary(settings: ModelSettings) -> Gateway | None:
    if settings.secondary is None:
        return None
    mode = settings.secondary_mode or settings.mode
    if mode not in ("gemini", "openai"):
        raise GatewayRefusedError("a secondary model needs a hosted adapter")
    endpoint = settings.secondary_endpoint or settings.endpoint
    key = settings.secondary_api_key or settings.api_key
    return hosted(mode, settings.secondary, endpoint, key, settings)


def load_gateway(environ: Mapping[str, str]) -> Gateway:
    return build_gateway(load_model_settings(environ), environ.get(ENVIRONMENT_VARIABLE, ""))


# Builds the adapters the settings name; production and the air-gap refuse what they must.
