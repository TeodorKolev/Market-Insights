import pytest
from datetime import datetime, timezone, timedelta
from unittest.mock import patch

from app.cache import get_cached, upsert_cache


async def test_get_cached_miss(session):
    result = await get_cached(session, "BTC")
    assert result is None


async def test_upsert_and_get_cached(session):
    payload = '{"symbol": "BTC"}'
    await upsert_cache(session, "BTC", payload)
    result = await get_cached(session, "BTC")
    assert result == payload


async def test_get_cached_symbol_normalized(session):
    payload = '{"symbol": "ETH"}'
    await upsert_cache(session, "eth", payload)
    result = await get_cached(session, "ETH")
    assert result == payload


async def test_get_cached_expired_returns_none(session):
    payload = '{"symbol": "BTC"}'
    await upsert_cache(session, "BTC", payload)

    stale = datetime.now(timezone.utc) - timedelta(seconds=9999)
    with patch("app.cache.datetime") as mock_dt:
        mock_dt.now.return_value = stale
        # TTL check computes (now - fetched_at): force now to be far in the future
        pass

    # Re-patch so that "now" is far ahead of fetched_at
    far_future = datetime.now(timezone.utc) + timedelta(seconds=9999)
    with patch("app.cache.datetime") as mock_dt:
        mock_dt.now.return_value = far_future
        result = await get_cached(session, "BTC")
    assert result is None


async def test_upsert_overwrites_existing(session):
    await upsert_cache(session, "BTC", '{"v": 1}')
    await upsert_cache(session, "BTC", '{"v": 2}')
    result = await get_cached(session, "BTC")
    assert result == '{"v": 2}'
