import pytest
from unittest.mock import AsyncMock, MagicMock, patch
import httpx

from app.coingecko import fetch_asset, _normalize


def _make_raw(symbol="BTC", coin_id="bitcoin"):
    return {
        "id": coin_id,
        "symbol": symbol.lower(),
        "name": "Bitcoin",
        "current_price": 50000.0,
        "price_change_24h": 500.0,
        "price_change_percentage_24h": 1.0,
        "market_cap": 1_000_000_000_000.0,
        "total_volume": 30_000_000_000.0,
        "high_24h": 51000.0,
        "low_24h": 49000.0,
    }


async def test_fetch_asset_returns_snapshot():
    search_resp = MagicMock()
    search_resp.status_code = 200
    search_resp.json.return_value = {"coins": [{"id": "bitcoin", "symbol": "BTC"}]}
    search_resp.raise_for_status = MagicMock()

    market_resp = MagicMock()
    market_resp.status_code = 200
    market_resp.json.return_value = [_make_raw()]
    market_resp.raise_for_status = MagicMock()

    mock_client = AsyncMock()
    mock_client.get = AsyncMock(side_effect=[search_resp, market_resp])
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=False)

    with patch("app.coingecko._make_client", return_value=mock_client):
        snapshot = await fetch_asset("BTC")

    assert snapshot.symbol == "BTC"
    assert snapshot.coingecko_id == "bitcoin"
    assert snapshot.current_price == 50000.0


async def test_fetch_asset_prefers_exact_ticker_match():
    search_resp = MagicMock()
    search_resp.status_code = 200
    search_resp.json.return_value = {
        "coins": [
            {"id": "wrong-coin", "symbol": "XBTC"},
            {"id": "bitcoin", "symbol": "BTC"},
        ]
    }
    search_resp.raise_for_status = MagicMock()

    market_resp = MagicMock()
    market_resp.status_code = 200
    market_resp.json.return_value = [_make_raw("BTC", "bitcoin")]
    market_resp.raise_for_status = MagicMock()

    mock_client = AsyncMock()
    mock_client.get = AsyncMock(side_effect=[search_resp, market_resp])
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=False)

    with patch("app.coingecko._make_client", return_value=mock_client):
        snapshot = await fetch_asset("BTC")

    assert snapshot.coingecko_id == "bitcoin"


async def test_fetch_asset_no_coins_raises_value_error():
    search_resp = MagicMock()
    search_resp.status_code = 200
    search_resp.json.return_value = {"coins": []}
    search_resp.raise_for_status = MagicMock()

    mock_client = AsyncMock()
    mock_client.get = AsyncMock(return_value=search_resp)
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=False)

    with patch("app.coingecko._make_client", return_value=mock_client):
        with pytest.raises(ValueError, match="No coin found"):
            await fetch_asset("BOGUS")


def test_normalize_handles_none_fields():
    raw = {
        "id": "bitcoin",
        "symbol": "btc",
        "name": "Bitcoin",
        "current_price": None,
        "price_change_24h": None,
        "price_change_percentage_24h": None,
        "market_cap": None,
        "total_volume": None,
        "high_24h": None,
        "low_24h": None,
    }
    snapshot = _normalize(raw)
    assert snapshot.current_price == 0.0
    assert snapshot.market_cap == 0.0
    assert snapshot.symbol == "BTC"
