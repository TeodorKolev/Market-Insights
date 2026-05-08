import json
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
import httpx

from tests.conftest import parse_sse

_ASSET = {
    "symbol": "BTC",
    "coingecko_id": "bitcoin",
    "name": "Bitcoin",
    "current_price": 50000.0,
    "price_change_24h": 500.0,
    "price_change_pct_24h": 1.0,
    "market_cap": 1_000_000_000_000.0,
    "volume_24h": 30_000_000_000.0,
    "high_24h": 51000.0,
    "low_24h": 49000.0,
    "last_updated": "2024-01-01T00:00:00Z",
}

_PREDICTION = {
    "symbol": "BTC",
    "sentiment": "bullish",
    "summary": "Bitcoin looks strong.",
    "disclaimer": "Not financial advice.",
    "generated_at": "2024-01-01T00:00:00Z",
    "model_used": "gemini-test",
}


def _mock_http(market_status=200, ai_status=200, ai_exc=None):
    market_resp = MagicMock()
    market_resp.status_code = market_status
    market_resp.json.return_value = _ASSET if market_status == 200 else {"detail": "not found"}

    ai_resp = MagicMock()
    ai_resp.status_code = ai_status
    ai_resp.json.return_value = _PREDICTION if ai_status == 200 else {"detail": "error"}

    mock = MagicMock()
    mock.get = AsyncMock(return_value=market_resp)
    if ai_exc:
        mock.post = AsyncMock(side_effect=ai_exc)
    else:
        mock.post = AsyncMock(return_value=ai_resp)
    return mock


async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_search_streams_market_and_prediction(client):
    with patch("app.routes.get_client", return_value=_mock_http()):
        resp = await client.get("/api/search/BTC")

    assert resp.status_code == 200
    events = parse_sse(resp.text)
    event_names = [e["event"] for e in events]
    assert "market" in event_names
    assert "prediction" in event_names

    market_data = json.loads(next(e["data"] for e in events if e["event"] == "market"))
    assert market_data["symbol"] == "BTC"
    assert market_data["current_price"] == 50000.0

    pred_data = json.loads(next(e["data"] for e in events if e["event"] == "prediction"))
    assert pred_data["sentiment"] == "bullish"


async def test_search_symbol_uppercased(client):
    with patch("app.routes.get_client", return_value=_mock_http()) as mock_get:
        await client.get("/api/search/btc")
    mock_http = mock_get.return_value
    called_url = mock_http.get.call_args[0][0]
    assert called_url.endswith("/BTC")


async def test_search_market_not_found_streams_error(client):
    with patch("app.routes.get_client", return_value=_mock_http(market_status=404)):
        resp = await client.get("/api/search/UNKNOWN")

    events = parse_sse(resp.text)
    assert any(e["event"] == "error" for e in events)
    error_data = json.loads(next(e["data"] for e in events if e["event"] == "error"))
    assert "UNKNOWN" in error_data["detail"]


async def test_search_market_service_error_streams_error(client):
    with patch("app.routes.get_client", return_value=_mock_http(market_status=500)):
        resp = await client.get("/api/search/BTC")

    events = parse_sse(resp.text)
    assert any(e["event"] == "error" for e in events)


async def test_search_ai_service_error_streams_prediction_error(client):
    with patch("app.routes.get_client", return_value=_mock_http(ai_status=500)):
        resp = await client.get("/api/search/BTC")

    events = parse_sse(resp.text)
    assert any(e["event"] == "prediction_error" for e in events)


async def test_search_ai_timeout_streams_prediction_error(client):
    with patch(
        "app.routes.get_client",
        return_value=_mock_http(ai_exc=httpx.TimeoutException("timed out")),
    ):
        resp = await client.get("/api/search/BTC")

    events = parse_sse(resp.text)
    assert any(e["event"] == "prediction_error" for e in events)
    pred_err = json.loads(next(e["data"] for e in events if e["event"] == "prediction_error"))
    assert "timed out" in pred_err["detail"].lower()
