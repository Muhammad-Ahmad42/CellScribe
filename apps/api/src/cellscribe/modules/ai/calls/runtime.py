import os
from collections.abc import Mapping
from dataclasses import dataclass
from decimal import Decimal

from cellscribe.core.config import ENVIRONMENT_VARIABLE
from cellscribe.integrations.model_gateway.factory import build_gateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, load_model_settings
from cellscribe.integrations.model_gateway.types import Gateway

MILLION = Decimal(1_000_000)


@dataclass(frozen=True)
class ModelRuntime:
    gateway: Gateway
    settings: ModelSettings
    production: bool = False

    def cost(self, tokens_in: int, tokens_out: int) -> Decimal:
        price = self.settings.prices[self.gateway.model]
        return (price.input * tokens_in + price.output * tokens_out) / MILLION


def load_runtime(environ: Mapping[str, str] | None = None) -> ModelRuntime:
    source = os.environ if environ is None else environ
    settings = load_model_settings(source)
    if settings.primary not in settings.prices:
        raise ValueError("CELLSCRIBE_MODEL_PRICES has no price for the primary model")
    environment = source.get(ENVIRONMENT_VARIABLE, "")
    return ModelRuntime(build_gateway(settings, environment), settings, environment == "production")


MODEL_SERVICE = "model"


class LazyRuntime:
    def __init__(self, environ: Mapping[str, str]) -> None:
        self._environ = dict(environ)
        self._runtime: ModelRuntime | None = None

    def get(self) -> ModelRuntime:
        if self._runtime is None:
            self._runtime = load_runtime(self._environ)
        return self._runtime


# The gateway with its settings, built from the environment only when a model call is first needed.
