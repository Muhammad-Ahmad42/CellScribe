import asyncio
import os
import re
from dataclasses import dataclass
from functools import lru_cache

from cellscribe.core.jobs.context import JobContext
from cellscribe.integrations.mail.interface import MailMessage, MailRefusedError
from cellscribe.integrations.mail.settings import MailSettings, load_mail_settings
from cellscribe.integrations.mail.smtp import _deliver, build

MAIL_SETTINGS_SERVICE = "agent_mail_settings"
MAX_REFERENCES = 2000
_BREAK = re.compile(r"[\r\n\x00]")


@dataclass(frozen=True)
class Threaded:
    to: str
    subject: str
    text: str
    in_reply_to: str
    references: str
    html: str = ""
    cc: tuple[str, ...] = ()


@lru_cache(maxsize=1)
def _from_environment() -> MailSettings:
    return load_mail_settings(os.environ)


def settings_for(context: JobContext) -> MailSettings:
    found = context.services.get(MAIL_SETTINGS_SERVICE)
    return found if isinstance(found, MailSettings) else _from_environment()


def chain(reply: Threaded) -> str:
    parts = [each for each in (*reply.references.split(), reply.in_reply_to) if each]
    return " ".join(dict.fromkeys(parts))[-MAX_REFERENCES:]


async def send_threaded(settings: MailSettings, reply: Threaded) -> str:
    built = build(
        settings, MailMessage(reply.to, reply.subject, reply.text, reply.html or reply.text).checked()
    )
    if not reply.html:
        built.clear_content()
        built.set_content(reply.text)
    del built["Auto-Submitted"]
    built["Auto-Submitted"] = "auto-replied"
    if reply.cc:
        if any(_BREAK.search(each) for each in reply.cc):
            raise MailRefusedError("a recipient holds a line break")
        built["Cc"] = ", ".join(reply.cc)
    built["In-Reply-To"] = reply.in_reply_to
    built["References"] = chain(reply)
    return await asyncio.to_thread(_deliver, settings, built)


# Sends an approved reply as plain text in the original thread, with In-Reply-To and References.
