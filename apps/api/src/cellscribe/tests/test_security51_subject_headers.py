from cellscribe.modules.intake.hook.parse import parse_headers

IMSI = "310150123456789"


def raw_message() -> bytes:
    lines = [
        "Message-ID: <one@example.test>",
        "From: Pat Lee <pat@example.test>",
        f"Subject: Drops for IMSI {IMSI}",
        "Date: Mon, 1 Jan 2026 00:00:00 +0000",
        "",
        "body",
    ]
    return "\r\n".join(lines).encode()


def test_kept_headers_do_not_carry_the_subject_that_the_subject_column_masks() -> None:
    kept = parse_headers(raw_message()).headers
    assert not any(IMSI in value for value in kept.values())


# Shows that the kept mail headers hold the raw subject that cs_support can read.
