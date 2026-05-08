import pytest
from unittest.mock import AsyncMock, patch, MagicMock
import httpx


async def test_missing_auth_header_returns_403(client_no_auth):
    resp = await client_no_auth.get("/api/search/BTC")
    assert resp.status_code == 403


async def test_invalid_bearer_token_returns_401(client_no_auth):
    with patch("app.auth._get_jwks", new_callable=AsyncMock) as mock_jwks:
        from jose import jwt as _jwt
        mock_jwks.return_value = {"keys": []}
        resp = await client_no_auth.get(
            "/api/search/BTC",
            headers={"Authorization": "Bearer not.a.real.token"},
        )
    assert resp.status_code == 401


async def test_keycloak_unreachable_returns_503(client_no_auth):
    import app.auth as auth_module
    auth_module._jwks_cache = None

    with patch("app.auth._get_jwks", new_callable=AsyncMock) as mock_jwks:
        mock_jwks.side_effect = httpx.ConnectError("refused")
        resp = await client_no_auth.get(
            "/api/search/BTC",
            headers={"Authorization": "Bearer dummy"},
        )
    assert resp.status_code == 503
