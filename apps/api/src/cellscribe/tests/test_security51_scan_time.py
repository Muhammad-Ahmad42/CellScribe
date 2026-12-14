import re
from pathlib import Path

from cellscribe.integrations.scanner.settings import load_scanner_settings

ROOT = Path(__file__).resolve().parents[5]
UPLOAD = ROOT / "apps/api/src/cellscribe/modules/intake/upload"
ENVIRON = {"CELLSCRIBE_SCANNER_HOST": "clamav", "CELLSCRIBE_SCANNER_PORT": "3310"}


def max_scan_seconds() -> float | None:
    found = re.search(r"^MaxScanTime\s+(\d+)", (ROOT / "infra/clamav/clamd.conf").read_text(), re.MULTILINE)
    return int(found.group(1)) / 1000 if found else None


def test_security51_clamd_ends_a_slow_scan_before_the_client_gives_up() -> None:
    limit = max_scan_seconds()
    assert limit is not None, "clamd.conf sets no MaxScanTime"
    assert limit < 30


def test_security51_scanner_settings_refuse_a_timeout_below_max_scan_time() -> None:
    limit = max_scan_seconds() or 120
    settings = load_scanner_settings({**ENVIRON, "CELLSCRIBE_SCANNER_TIMEOUT_SECONDS": "30"})
    assert settings.timeout_seconds > limit, "a 30 s timeout is accepted"


def test_security51_upload_route_takes_a_rate_limit() -> None:
    source = "".join(path.read_text() for path in UPLOAD.glob("*.py"))
    assert "rate_limits" in source, "the upload path takes no rate limit"


# Reproduces the security finding on scan time limits and upload rate limits for batch 5.1.
