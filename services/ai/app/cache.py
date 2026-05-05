from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from .models import PredictionCache
from .settings import settings


async def get_cached(session: AsyncSession, symbol: str) -> str | None:
    row = await session.get(PredictionCache, symbol.upper())
    if row is None:
        return None
    age = (datetime.now(timezone.utc) - row.generated_at.replace(tzinfo=timezone.utc)).total_seconds()
    if age > settings.cache_ttl_seconds:
        return None
    return row.prediction_json


async def upsert_cache(session: AsyncSession, symbol: str, prediction_json: str) -> None:
    row = PredictionCache(
        symbol=symbol.upper(),
        prediction_json=prediction_json,
        generated_at=datetime.now(timezone.utc),
    )
    await session.merge(row)
    await session.commit()
