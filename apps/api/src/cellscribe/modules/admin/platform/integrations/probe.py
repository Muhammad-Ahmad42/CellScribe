from urllib.parse import quote

import httpx2

from cellscribe.modules.admin.platform.outbound import OutboundRefusedError, fetch

SLACK_TEST = "https://slack.com/api/auth.test"
TENANT_PAGE = "https://login.microsoftonline.com/{tenant}/v2.0/.well-known/openid-configuration"


async def slack(client: httpx2.AsyncClient, secret: str | None) -> str | None:
    if not secret:
        return "No bot token is saved."
    answer = await fetch(client, "POST", SLACK_TEST, {"Authorization": f"Bearer {secret}"})
    try:
        body = answer.json()
    except ValueError:
        return "Slack gave an answer that could not be read."
    return None if isinstance(body, dict) and body.get("ok") is True else "Slack refused the token."


async def teams(client: httpx2.AsyncClient, tenant: object) -> str | None:
    if not isinstance(tenant, str) or not tenant:
        return "No tenant is saved."
    answer = await fetch(client, "GET", TENANT_PAGE.format(tenant=quote(tenant, safe="")))
    return None if answer.status_code == 200 else "Microsoft did not know the tenant."


async def address(client: httpx2.AsyncClient, url: object) -> str | None:
    if not isinstance(url, str) or not url:
        return "No address is saved."
    answer = await fetch(client, "GET", url)
    return None if answer.status_code < 500 else "The system answered with an error."


async def run(
    client: httpx2.AsyncClient, kind: str, config: dict[str, object], secret: str | None
) -> str | None:
    try:
        if kind == "slack":
            return await slack(client, secret)
        if kind == "microsoft_teams":
            return await teams(client, config.get("account"))
        return await address(client, config.get("address"))
    except OutboundRefusedError as refused:
        return refused.reason


# What a test of each kind checks: Slack's token, Microsoft's tenant, or that the address answers.
