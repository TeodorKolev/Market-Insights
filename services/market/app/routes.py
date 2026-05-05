from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from .db import get_session
from .cache import get_cached, upsert_cache
from .coingecko import fetch_asset
from .models import AssetSnapshot

router = APIRouter()


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.get("/market/{symbol}", response_model=AssetSnapshot)
async def get_market(symbol: str, session: AsyncSession = Depends(get_session)):
    symbol = symbol.upper()

    cached = await get_cached(session, symbol)
    if cached:
        return AssetSnapshot.model_validate_json(cached)

    try:
        snapshot = await fetch_asset(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"CoinGecko error: {exc}")

    await upsert_cache(session, symbol, snapshot.model_dump_json())
    return snapshot
