from collections.abc import MutableMapping

SWITCHES = ("LANGSMITH_TRACING", "LANGCHAIN_TRACING_V2", "LANGCHAIN_TRACING")


class TracingEnabledError(RuntimeError):
    pass


def switch_off(environ: MutableMapping[str, str]) -> None:
    for name in SWITCHES:
        if environ.get(name, "").strip().lower() in {"true", "1", "yes", "on"}:
            raise TracingEnabledError(f"{name} must not be enabled for the agent")
    environ["LANGSMITH_TRACING"] = "false"
    environ["LANGCHAIN_TRACING_V2"] = "false"


# Keeps LangSmith tracing off in the worker, and refuses to start when it was switched on explicitly.
