import json
import pytest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch

from app.models import AssetSnapshot

_SNAPSHOT = AssetSnapshot(
    symbol="BTC",
    coingecko_id="bitcoin",
    name="Bitcoin",
    current_price=50000.0,
    price_change_24h=500.0,
    price_change_pct_24h=1.0,
    market_cap=1_000_000_000_000.0,
    volume_24h=30_000_000_000.0,
    high_24h=51000.0,
    low_24h=49000.0,
    last_updated=datetime(2024, 1, 1, tzinfo=timezone.utc),
)


async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_get_market_cache_miss_calls_coingecko(client):
    with patch("app.routes.fetch_asset", new_callable=AsyncMock, return_value=_SNAPSHOT):
        resp = await client.get("/market/BTC")

    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "BTC"
    assert data["current_price"] == 50000.0
    assert data["name"] == "Bitcoin"


async def test_get_market_symbol_uppercased(client):
    with patch("app.routes.fetch_asset", new_callable=AsyncMock, return_value=_SNAPSHOT) as mock_fetch:
        await client.get("/market/btc")
    mock_fetch.assert_awaited_once_with("BTC")


async def test_get_market_cache_hit_skips_coingecko(client, session):
    from app.cache import upsert_cache
    await upsert_cache(session, "BTC", _SNAPSHOT.model_dump_json())

    with patch("app.routes.fetch_asset", new_callable=AsyncMock) as mock_fetch:
        resp = await client.get("/market/BTC")

    assert resp.status_code == 200
    mock_fetch.assert_not_awaited()
    assert resp.json()["symbol"] == "BTC"


async def test_get_market_not_found_returns_404(client):
    with patch("app.routes.fetch_asset", new_callable=AsyncMock, side_effect=ValueError("No coin found")):
        resp = await client.get("/market/DOESNOTEXIST")

    assert resp.status_code == 404
    assert "No coin found" in resp.json()["detail"]


async def test_get_market_coingecko_error_returns_502(client):
    with patch("app.routes.fetch_asset", new_callable=AsyncMock, side_effect=RuntimeError("API error")):
        resp = await client.get("/market/BTC")

    assert resp.status_code == 502
    assert "CoinGecko error" in resp.json()["detail"]
