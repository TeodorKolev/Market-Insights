import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from .settings import settings

_jwks_cache: dict | None = None

bearer_scheme = HTTPBearer()


async def _get_jwks() -> dict:
    global _jwks_cache
    if _jwks_cache is None:
        # Construct JWKS URI from the internal issuer URL directly — avoids
        # fetching the discovery doc whose returned URLs use the public hostname
        # (localhost:8080) which is not reachable from inside the container.
        jwks_uri = f"{settings.keycloak_issuer}/protocol/openid-connect/certs"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(jwks_uri)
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
            audience="account",
            issuer=settings.keycloak_issuer_public,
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
                audience="account",
                issuer=settings.keycloak_issuer_public,
            )
            return payload
        except JWTError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token: {exc}",
                headers={"WWW-Authenticate": "Bearer"},
            )
