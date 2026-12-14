import re
from dataclasses import dataclass, field
from typing import Protocol, runtime_checkable

_BREAK = re.compile(r"[\r\n\x00]")
MAX_ATTACHMENT_BYTES = 10_000_000


class MailRefusedError(ValueError):
    pass


class MailSendError(Exception):
    def __init__(self, code: str, *, permanent: bool) -> None:
        super().__init__(code)
        self.code = code
        self.permanent = permanent


@dataclass(frozen=True)
class Attachment:
    filename: str
    media_type: str
    data: bytes


@dataclass(frozen=True)
class MailMessage:
    to: str
    subject: str
    text: str
    html: str
    attachments: tuple[Attachment, ...] = field(default_factory=tuple)

    def checked(self) -> "MailMessage":
        for value in (self.to, self.subject):
            if not value or _BREAK.search(value):
                raise MailRefusedError("a recipient or subject holds a line break")
        for each in self.attachments:
            if _BREAK.search(each.filename):
                raise MailRefusedError("an attachment name holds a line break")
        return self


@runtime_checkable
class Sender(Protocol):
    async def send(self, message: MailMessage) -> str: ...


# The mail interface: a checked message, a send that returns its message ID, and typed failures.
