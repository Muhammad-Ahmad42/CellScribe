from cellscribe.core.text.patterns import EMAIL, EMAIL_MARK, IMSI, IMSI_MARK, PHONE, PHONE_MARK

TEXT_LIMIT = 20_000


class TextTooLongError(ValueError):
    pass


def mask_personal(text: str, limit: int = TEXT_LIMIT) -> str:
    if len(text) > limit:
        raise TextTooLongError(f"text of {len(text)} characters is over the cap of {limit}")
    masked = EMAIL.sub(EMAIL_MARK, text)
    masked = IMSI.sub(IMSI_MARK, masked)
    return PHONE.sub(PHONE_MARK, masked)


# Masks email addresses, IMSIs and phone numbers, and refuses text over the cap instead of cutting it.
