from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from .db import get_session
from .cache import get_cached, upsert_cache
from .gemini import generate_prediction
from .models import AssetSnapshot, AIPrediction

router = APIRouter()


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.post("/predict", response_model=AIPrediction)
async def predict(asset: AssetSnapshot, session: AsyncSession = Depends(get_session)):
    symbol = asset.symbol.upper()

    cached = await get_cached(session, symbol)
    if cached:
        return AIPrediction.model_validate_json(cached)

    try:
        prediction = await generate_prediction(asset)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gemini error: {exc}")

    await upsert_cache(session, symbol, prediction.model_dump_json())
    return prediction
