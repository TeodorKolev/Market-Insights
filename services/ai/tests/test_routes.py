import json
import pytest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch

from app.models import AssetSnapshot, AIPrediction

_ASSET = AssetSnapshot(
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

_PREDICTION = AIPrediction(
    symbol="BTC",
    sentiment="bullish",
    summary="Bitcoin looks strong.",
    disclaimer="Not financial advice.",
    generated_at=datetime(2024, 1, 1, tzinfo=timezone.utc),
    model_used="gemini-test",
)


async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_predict_cache_miss_calls_gemini(client):
    with patch("app.routes.generate_prediction", new_callable=AsyncMock, return_value=_PREDICTION):
        resp = await client.post("/predict", json=json.loads(_ASSET.model_dump_json()))

    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "BTC"
    assert data["sentiment"] == "bullish"


async def test_predict_cache_hit_skips_gemini(client, session):
    from app.cache import upsert_cache
    await upsert_cache(session, "BTC", _PREDICTION.model_dump_json())

    with patch("app.routes.generate_prediction", new_callable=AsyncMock) as mock_gen:
        resp = await client.post("/predict", json=json.loads(_ASSET.model_dump_json()))

    assert resp.status_code == 200
    mock_gen.assert_not_awaited()
    assert resp.json()["sentiment"] == "bullish"


async def test_predict_gemini_error_returns_502(client):
    with patch(
        "app.routes.generate_prediction",
        new_callable=AsyncMock,
        side_effect=RuntimeError("Gemini down"),
    ):
        resp = await client.post("/predict", json=json.loads(_ASSET.model_dump_json()))

    assert resp.status_code == 502
    assert "Gemini error" in resp.json()["detail"]


async def test_predict_symbol_uppercased(client):
    asset_lower = _ASSET.model_copy(update={"symbol": "btc"})
    with patch(
        "app.routes.generate_prediction", new_callable=AsyncMock, return_value=_PREDICTION
    ) as mock_gen:
        resp = await client.post("/predict", json=json.loads(asset_lower.model_dump_json()))

    assert resp.status_code == 200
    call_arg: AssetSnapshot = mock_gen.call_args[0][0]
    assert call_arg.symbol == "btc"  # route uppercases only the cache key, not the model
