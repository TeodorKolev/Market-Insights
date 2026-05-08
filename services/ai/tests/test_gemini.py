import pytest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.models import AssetSnapshot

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


def _mock_gemini_response(text: str):
    resp = MagicMock()
    resp.text = text
    return resp


async def test_generate_prediction_valid_json():
    from app.gemini import generate_prediction

    raw = '{"sentiment": "bullish", "summary": "BTC momentum is strong."}'
    with patch("app.gemini._call_gemini", new_callable=AsyncMock, return_value=_mock_gemini_response(raw)):
        prediction = await generate_prediction(_ASSET)

    assert prediction.symbol == "BTC"
    assert prediction.sentiment == "bullish"
    assert prediction.summary == "BTC momentum is strong."
    assert prediction.disclaimer != ""
    assert prediction.model_used != ""


async def test_generate_prediction_markdown_wrapped_json():
    from app.gemini import generate_prediction

    raw = '```json\n{"sentiment": "bearish", "summary": "Downtrend expected."}\n```'
    with patch("app.gemini._call_gemini", new_callable=AsyncMock, return_value=_mock_gemini_response(raw)):
        prediction = await generate_prediction(_ASSET)

    assert prediction.sentiment == "bearish"
    assert prediction.summary == "Downtrend expected."


async def test_generate_prediction_invalid_json_falls_back():
    from app.gemini import generate_prediction

    with patch(
        "app.gemini._call_gemini",
        new_callable=AsyncMock,
        return_value=_mock_gemini_response("not valid json at all"),
    ):
        prediction = await generate_prediction(_ASSET)

    assert prediction.sentiment == "neutral"
    assert "Unable to generate" in prediction.summary


async def test_generate_prediction_unknown_sentiment_normalized():
    from app.gemini import generate_prediction

    raw = '{"sentiment": "very_bullish", "summary": "Moon!"}'
    with patch("app.gemini._call_gemini", new_callable=AsyncMock, return_value=_mock_gemini_response(raw)):
        prediction = await generate_prediction(_ASSET)

    assert prediction.sentiment == "neutral"


async def test_generate_prediction_missing_summary_key():
    from app.gemini import generate_prediction

    raw = '{"sentiment": "neutral"}'
    with patch("app.gemini._call_gemini", new_callable=AsyncMock, return_value=_mock_gemini_response(raw)):
        prediction = await generate_prediction(_ASSET)

    assert prediction.summary == "No summary available."
