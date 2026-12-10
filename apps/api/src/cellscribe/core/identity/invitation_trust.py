from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.core.identity.settings import IdentitySettings


def may_accept_invitation_by_email(claims: IdentityClaims, settings: IdentitySettings) -> bool:
    if claims.email_verified is not True or claims.issuer != settings.issuer:
        return False
    provider = claims.identity_provider
    return provider is None or provider in settings.platform_providers


# B102: a verified email accepts an invitation only from the pinned issuer and a platform-controlled provider.
