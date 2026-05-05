import asyncio
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from .auth import verify_token
from .models import AssetSnapshot, AIPrediction, MarketInsightResponse
from .settings import settings

router = APIRouter()

_http_client: httpx.AsyncClient | None = None


def get_client() -> httpx.AsyncClient:
    global _http_client
    if _http_client is None or _http_client.is_closed:
        _http_client = httpx.AsyncClient(timeout=httpx.Timeout(15.0))
    return _http_client


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.get("/api/search", response_model=MarketInsightResponse)
async def search(
    symbol: str = Query(..., min_length=1, max_length=20),
    _token: dict = Depends(verify_token),
):
    client = get_client()

    async def fetch_market() -> AssetSnapshot:
        resp = await client.get(f"{settings.market_service_url}/market/{symbol}")
        if resp.status_code == 404:
            raise HTTPException(status_code=404, detail=f"Asset '{symbol}' not found")
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Market service error")
        return AssetSnapshot.model_validate(resp.json())

    async def fetch_prediction(asset: AssetSnapshot) -> AIPrediction | None:
        try:
            resp = await client.post(
                f"{settings.ai_service_url}/predict",
                json=asset.model_dump(mode="json"),
                timeout=30.0,
            )
            if resp.status_code == 200:
                return AIPrediction.model_validate(resp.json())
        except Exception:
            pass
        return None

    asset = await fetch_market()
    prediction = await fetch_prediction(asset)

    return MarketInsightResponse(asset=asset, prediction=prediction)
