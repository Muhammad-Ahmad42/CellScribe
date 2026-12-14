import asyncio

from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.etags import IfMatch, etag
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.idempotency.upload import upload_hash
from cellscribe.core.ids import uuid7
from cellscribe.integrations.scanner.verdicts import Scanner
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.modules.delivery.branding import service
from cellscribe.modules.delivery.branding.logo_image import Logo, decode_logo
from cellscribe.modules.delivery.branding.logo_upload import Received, receive_logo, require_clean


def details_of(received: Received, logo: Logo) -> dict[str, object]:
    return {
        "file_name": received.name,
        "media_type": logo.media_type,
        "width_px": logo.width,
        "height_px": logo.height,
        "size_bytes": len(received.data),
    }


async def upload_logo(
    context: WorkspaceContext,
    request: Request,
    key: str,
    expected: IfMatch,
    stores: tuple[Storage, Scanner],
) -> JSONResponse:
    storage, scanner = stores
    received = await receive_logo(request)
    await require_clean(scanner, received.data)
    logo = await decode_logo(received.data)
    span = uuid7()
    master = workspace_key(context.workspace_id, "branding", f"{span}-logo.png")
    mail = workspace_key(context.workspace_id, "branding", f"{span}-mail.png")
    await storage.put(master, logo.master)
    await storage.put(mail, logo.mail)
    fingerprint = upload_hash(request.method, request.url.path, received.sha256, received.name, None)
    kept: list[bool] = []

    async def work(session: AsyncSession) -> Answer:
        shown = await service.replace_logo(
            session, context, expected, details_of(received, logo), (master, mail, span)
        )
        kept.append(True)
        return Answer(200, shown, {"ETag": etag(shown.version)})

    try:
        reply = await run_once(context, RequestKey(key, fingerprint), work)
    except BaseException:
        await asyncio.shield(drop(storage, master, mail))
        raise
    if not kept:
        await drop(storage, master, mail)
    return reply


async def drop(storage: Storage, *keys: StorageKey) -> None:
    for each in keys:
        await storage.delete(each)


# The logo upload: size, scan, decode in a child, store the pair, then one idempotent transaction.
