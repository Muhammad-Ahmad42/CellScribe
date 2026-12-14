from collections.abc import Mapping

SYNC_PREFIX = "CELLSCRIBE_KEYCLOAK_SYNC_"
OPERATOR_LOGIN_VARIABLE = "CELLSCRIBE_DATABASE_OPERATOR_PASSWORD"
REFUSAL = "{name} must not be set in the API's environment; only the worker or migration container gets it"


class WorkerSecretError(RuntimeError):
    pass


def refuse_worker_secrets(environ: Mapping[str, str]) -> None:
    for name in sorted(environ):
        if name.startswith(SYNC_PREFIX) or name == OPERATOR_LOGIN_VARIABLE:
            raise WorkerSecretError(REFUSAL.format(name=name))


# Startup guard: the API refuses to run holding a secret meant for the worker or the migration step.
