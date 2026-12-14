import asyncio
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr, make_msgid

from cellscribe.integrations.mail.interface import MailMessage, MailSendError
from cellscribe.integrations.mail.settings import MailSettings

BRAND = "CellScribe"


def build(settings: MailSettings, message: MailMessage) -> EmailMessage:
    found = EmailMessage()
    found["From"] = formataddr((BRAND, settings.sender))
    found["To"] = message.to
    found["Subject"] = message.subject
    found["Message-ID"] = make_msgid(domain=settings.sender.rsplit("@", 1)[-1])
    found["Auto-Submitted"] = "auto-generated"
    found.set_content(message.text)
    found.add_alternative(message.html, subtype="html")
    for each in message.attachments:
        main, _, sub = each.media_type.partition("/")
        found.add_attachment(each.data, maintype=main, subtype=sub, filename=each.filename)
    return found


def _connect(settings: MailSettings) -> smtplib.SMTP:
    timeout = settings.timeout_seconds
    if settings.security == "tls":
        return smtplib.SMTP_SSL(
            settings.host, settings.port, timeout=timeout, context=ssl.create_default_context()
        )
    client = smtplib.SMTP(settings.host, settings.port, timeout=timeout)
    if settings.security == "starttls":
        client.starttls(context=ssl.create_default_context())
    return client


def _deliver(settings: MailSettings, built: EmailMessage) -> str:
    try:
        with _connect(settings) as client:
            if settings.username and settings.password:
                client.login(settings.username, settings.password.get_secret_value())
            client.send_message(built)
    except smtplib.SMTPRecipientsRefused as error:
        codes = [each[0] for each in error.recipients.values()]
        raise MailSendError(
            f"smtp_{codes[0] if codes else 550}", permanent=bool(codes) and codes[0] >= 500
        ) from None
    except smtplib.SMTPResponseException as error:
        raise MailSendError(f"smtp_{error.smtp_code}", permanent=error.smtp_code >= 500) from None
    except (smtplib.SMTPException, OSError):
        raise MailSendError("connection", permanent=False) from None
    return str(built["Message-ID"])


class SmtpSender:
    def __init__(self, settings: MailSettings) -> None:
        self.settings = settings

    async def send(self, message: MailMessage) -> str:
        built = build(self.settings, message.checked())
        return await asyncio.to_thread(_deliver, self.settings, built)


# The SMTP driver: smtplib in a thread, one message per address, 4xx and lost connections kept apart from 5xx.
