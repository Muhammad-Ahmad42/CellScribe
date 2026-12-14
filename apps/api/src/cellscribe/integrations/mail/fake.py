from cellscribe.integrations.mail.interface import MailMessage, MailSendError


class FakeSender:
    def __init__(self, fail: MailSendError | None = None) -> None:
        self.sent: list[MailMessage] = []
        self.fail = fail

    async def send(self, message: MailMessage) -> str:
        message.checked()
        if self.fail is not None:
            raise self.fail
        self.sent.append(message)
        return f"<fake-{len(self.sent)}@cellscribe.test>"


# A recording sender for tests: keeps what it was given, or fails the way it is told to.
