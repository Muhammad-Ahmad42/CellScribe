import pytest

from cellscribe.modules.intake.gate.sender import authentication_passes

FROM = "ceo@bank.com"
PREFIX = "mx; dkim=none; dmarc=none header.from=bank.com; "
QUOTED = '"a);dmarc=pass x"@evil.com'
DKIM_QUOTED = '"a)b;dkim=pass header.d=bank.com x"@evil.com'
SPOOFS = [
    PREFIX + f"spf=pass (mx: domain of {QUOTED} designates 1.2.3.4) smtp.mailfrom={QUOTED}",
    "mx; dkim=none; dmarc=none header.from=bank.com; "
    f"spf=fail (mx: domain of {DKIM_QUOTED} does not designate) smtp.mailfrom={DKIM_QUOTED}",
]


@pytest.mark.parametrize("raw", SPOOFS)
def test_envelope_text_cannot_inject_a_pass(raw: str) -> None:
    assert authentication_passes(raw, FROM) is False


# Probes that attacker-chosen envelope text cannot turn a spoofed From into a passing check.
