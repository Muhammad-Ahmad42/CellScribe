from dataclasses import dataclass

from cellscribe.modules.agent.types import Settings

CHARS_PER_TOKEN = 4


@dataclass
class Spent:
    started: float
    tokens_out: int = 0


def tokens_of(text: str) -> int:
    return len(text) // CHARS_PER_TOKEN + 1


def exceeded(settings: Settings, spent: Spent, now: float, system: str, prompt: str) -> str | None:
    if now - spent.started > settings.max_seconds:
        return "budget_seconds"
    if spent.tokens_out >= settings.max_tokens_out:
        return "budget_tokens_out"
    if tokens_of(system) + tokens_of(prompt) > settings.max_tokens_in:
        return "budget_tokens_in"
    return None


# The run budgets in the agent's settings, checked before every model call: time, output and input size.
