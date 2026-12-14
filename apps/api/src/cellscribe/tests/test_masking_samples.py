from cellscribe.modules.intake.masking import mask

NOC_EMAIL = """Hi team,
From: Amara Okafor <amara.okafor@operator.example>
Subject: Drop rate on LON-0042
Call me on +44 7700 900123 or 0300-1234567.
Subscriber 234150999999999 lost service on cell LON-0042 at 2026-11-18 03:12.
Contact amara.okafor@operator.example for the trace.
Thanks, Amara Okafor
"""


def test_header_like_lines_lose_their_values_and_keep_their_names() -> None:
    masked = mask(NOC_EMAIL)
    assert "From: [header value]" in masked
    assert "Subject: [header value]" in masked
    assert "Drop rate on" not in masked


def test_phone_numbers_in_telecom_shapes_are_masked() -> None:
    masked = mask("Call +44 7700 900123, 0300-1234567, 00923001234567 or (555) 123-4567.")
    assert masked.count("[phone number]") == 4
    assert not any(character.isdigit() for character in masked)


def test_an_imsi_is_masked_and_a_date_or_cell_name_is_not() -> None:
    masked = mask("IMSI 234150999999999 on LON-0042 at 2026-11-18 03:12, drop rate 0.4 %")
    assert "[IMSI]" in masked
    assert "2026-11-18 03:12" in masked
    assert "LON-0042" in masked
    assert "0.4 %" in masked


def test_email_addresses_are_masked() -> None:
    assert mask("Write to a.b+c@sub.operator.example now") == "Write to [email address] now"


def test_names_from_the_headers_are_masked_in_the_text() -> None:
    masked = mask("Thanks, Amara Okafor and amara okafor", names=("Amara Okafor", "Al"))
    assert masked == "Thanks, [name] and [name]"


def test_other_headers_with_the_x_prefix_are_masked_and_plain_labels_are_not() -> None:
    masked = mask("X-Mailer: Outlook 16\nCell: LON-0042\nRegion: North")
    assert masked == "X-Mailer: [header value]\nCell: LON-0042\nRegion: North"


def test_a_very_long_run_masks_quickly_and_is_clipped() -> None:
    masked = mask("a" * 500_000 + "@")
    assert len(masked) <= 100_001


def test_a_name_in_free_text_without_a_header_is_not_found() -> None:
    assert "Chidi" in mask("Please ask Chidi about the sector swap")


# Unit tests for masking with telecom-shaped samples.
