import os
from functools import lru_cache

from cellscribe.core.jobs.context import JobContext
from cellscribe.integrations.mail.interface import Sender
from cellscribe.integrations.mail.settings import MailSettings, load_mail_settings
from cellscribe.integrations.mail.smtp import SmtpSender

MAIL_SERVICE = "mail"
WEB_SERVICE = "mail_web_address"


@lru_cache(maxsize=1)
def _from_environment() -> tuple[Sender, MailSettings]:
    settings = load_mail_settings(os.environ)
    return SmtpSender(settings), settings


def sender_for(context: JobContext) -> Sender:
    found = context.services.get(MAIL_SERVICE)
    if isinstance(found, Sender):
        return found
    return _from_environment()[0]


def web_address_for(context: JobContext) -> str:
    found = context.services.get(WEB_SERVICE)
    address = found if isinstance(found, str) else _from_environment()[1].web_address
    return address.rstrip("/")


# The sender and web address a send job uses: given by the worker or tests, else from the environment.
