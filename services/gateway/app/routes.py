import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from .auth import verify_token
from .models import AssetSnapshot, AIPrediction
from .settings import settings

router = APIRouter()

_http_client: httpx.AsyncClient | None = None


def get_client() -> httpx.AsyncClient:
    global _http_client
    if _http_client is None or _http_client.is_closed:
        _http_client = httpx.AsyncClient(timeout=httpx.Timeout(15.0))
    return _http_client


async def _get_asset(client: httpx.AsyncClient, symbol: str) -> AssetSnapshot:
    resp = await client.get(f"{settings.market_service_url}/market/{symbol}")
    if resp.status_code == 404:
        raise HTTPException(status_code=404, detail=f"Asset '{symbol}' not found")
    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail="Market service error")
    return AssetSnapshot.model_validate(resp.json())


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.get("/api/market/{symbol}", response_model=AssetSnapshot)
async def get_market(
    symbol: str,
    _token: dict = Depends(verify_token),
):
    return await _get_asset(get_client(), symbol.upper())


@router.get("/api/predict/{symbol}", response_model=AIPrediction)
async def get_prediction(
    symbol: str,
    _token: dict = Depends(verify_token),
):
    client = get_client()
    asset = await _get_asset(client, symbol.upper())

    try:
        resp = await client.post(
            f"{settings.ai_service_url}/predict",
            json=asset.model_dump(mode="json"),
            timeout=60.0,
        )
        if resp.status_code == 200:
            return AIPrediction.model_validate(resp.json())
        raise HTTPException(status_code=502, detail="AI service error")
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="AI prediction timed out")
