from fastapi import APIRouter, Request, Response

from cellscribe.modules.intake.hook import service

router = APIRouter(prefix="/v1/hooks", tags=["hooks"])


@router.post(
    "/mail-routing",
    operation_id="receiveRoutedMail",
    status_code=202,
    response_class=Response,
    include_in_schema=True,
    summary="Take one email from the hosted mailbox's edge worker (internal)",
    description=(
        "Internal. The raw message is the body, signed by the edge worker; the signature is the only "
        "credential. Answers 202 for a stored message and for an address no mailbox has, 401 for any "
        "signature failure, 413, 429 or 503."
    ),
)
async def receive_routed_mail(request: Request) -> Response:
    await service.receive(request)
    return Response(status_code=202)


# The hook's route, POST /v1/hooks/mail-routing, outside sign-in and checked by its signature.
