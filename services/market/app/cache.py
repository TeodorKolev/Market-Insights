from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from .models import MarketCache
from .settings import settings


async def get_cached(session: AsyncSession, symbol: str) -> str | None:
    row = await session.get(MarketCache, symbol.upper())
    if row is None:
        return None
    age = (datetime.now(timezone.utc) - row.fetched_at.replace(tzinfo=timezone.utc)).total_seconds()
    if age > settings.cache_ttl_seconds:
        return None
    return row.data_json


async def upsert_cache(session: AsyncSession, symbol: str, data_json: str) -> None:
    row = MarketCache(
        symbol=symbol.upper(),
        data_json=data_json,
        fetched_at=datetime.now(timezone.utc),
    )
    await session.merge(row)
    await session.commit()
