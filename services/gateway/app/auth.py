import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from .settings import settings

_jwks_cache: dict | None = None
_oidc_config_cache: dict | None = None

bearer_scheme = HTTPBearer()


async def _get_oidc_config() -> dict:
    global _oidc_config_cache
    if _oidc_config_cache is None:
        url = f"{settings.keycloak_issuer}/.well-known/openid-configuration"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            _oidc_config_cache = resp.json()
    return _oidc_config_cache


async def _get_jwks() -> dict:
    global _jwks_cache
    if _jwks_cache is None:
        config = await _get_oidc_config()
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(config["jwks_uri"])
            resp.raise_for_status()
            _jwks_cache = resp.json()
    return _jwks_cache


async def verify_token(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> dict:
    global _jwks_cache
    token = credentials.credentials
    try:
        jwks = await _get_jwks()
    except httpx.ConnectError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Cannot reach identity provider: {exc}",
        )
    try:
        payload = jwt.decode(
            token,
            jwks,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
        return payload
    except JWTError:
        # Refresh JWKS once and retry (handles key rotation)
        _jwks_cache = None
        try:
            jwks = await _get_jwks()
            payload = jwt.decode(
                token,
                jwks,
                algorithms=["RS256"],
                options={"verify_aud": False},
            )
            return payload
        except JWTError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token: {exc}",
                headers={"WWW-Authenticate": "Bearer"},
            )
