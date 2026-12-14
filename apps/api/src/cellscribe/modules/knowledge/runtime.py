import logging
from collections.abc import Mapping

from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE, LazyRuntime, ModelRuntime

logger = logging.getLogger("cellscribe.knowledge")


def resolve(lazy: object) -> ModelRuntime | None:
    if not isinstance(lazy, LazyRuntime):
        return None
    try:
        return lazy.get()
    except Exception:
        logger.warning("the model runtime is not available")
        return None


def runtime_of(services: Mapping[str, object]) -> ModelRuntime | None:
    return resolve(services.get(MODEL_SERVICE))


# Finds the model runtime among a job's services, or from the app's lazy runtime; none when not set up.
