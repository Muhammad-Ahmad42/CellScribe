import os
from collections.abc import Mapping

from pydantic import BaseModel, ConfigDict, Field, model_validator

from cellscribe.integrations.scanner.clamd import ClamdScanner

HOST_VARIABLE = "CELLSCRIBE_SCANNER_HOST"
PORT_VARIABLE = "CELLSCRIBE_SCANNER_PORT"
TIMEOUT_VARIABLE = "CELLSCRIBE_SCANNER_TIMEOUT_SECONDS"
MAX_SCAN_SECONDS = 25


class ScannerSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    host: str = Field(min_length=1, max_length=253, pattern=r"^[A-Za-z0-9.:-]+$")
    port: int = Field(ge=1, le=65535)
    timeout_seconds: float = Field(ge=1, le=600)

    @model_validator(mode="after")
    def outlasts_clamd(self) -> "ScannerSettings":
        if self.timeout_seconds <= MAX_SCAN_SECONDS:
            raise ValueError("the scanner timeout must be above clamd's MaxScanTime of 25 seconds")
        return self


def load_scanner_settings(environ: Mapping[str, str] | None = None) -> ScannerSettings:
    source = os.environ if environ is None else environ
    return ScannerSettings.model_validate(
        {
            "host": source.get(HOST_VARIABLE),
            "port": source.get(PORT_VARIABLE),
            "timeout_seconds": source.get(TIMEOUT_VARIABLE),
        }
    )


def load_scanner(environ: Mapping[str, str] | None = None) -> ClamdScanner:
    found = load_scanner_settings(environ)
    return ClamdScanner(found.host, found.port, found.timeout_seconds)


# Scanner settings from the environment, no defaults: clamd's host, port and the time limit of one scan.
