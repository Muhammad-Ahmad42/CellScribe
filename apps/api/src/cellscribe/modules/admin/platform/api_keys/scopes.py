from cellscribe.modules.admin.platform.api_keys.schemas import ApiKeyScope, ApiKeyScopeList

MAX_EXPIRY_DAYS = 365
SCOPES = (
    ApiKeyScope(scope="issues:read", label="Read issues"),
    ApiKeyScope(scope="tickets:write", label="Write tickets"),
    ApiKeyScope(scope="mcp:read", label="Read through MCP"),
)
LABELS = {each.scope: each.label for each in SCOPES}


def scope_list() -> ApiKeyScopeList:
    return ApiKeyScopeList(data=list(SCOPES), max_expiry_days=MAX_EXPIRY_DAYS)


def words(scopes: list[str]) -> list[ApiKeyScope]:
    return [ApiKeyScope(scope=each, label=LABELS.get(each, each)) for each in scopes]


# The scopes a key may take, in the order J15 shows them, and the longest expiry.
