import json
import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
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


def _sse(event: str, data: str) -> str:
    return f"event: {event}\ndata: {data}\n\n"


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.get("/api/search/{symbol}")
async def search(
    symbol: str,
    request: Request,
    _token: dict = Depends(verify_token),
):
    async def event_stream():
        client = get_client()
        symbol_upper = symbol.upper()

        # Step 1 — fetch market data from Service B
        resp = await client.get(f"{settings.market_service_url}/market/{symbol_upper}")
        if resp.status_code == 404:
            yield _sse("error", json.dumps({"detail": f"Asset '{symbol_upper}' not found"}))
            return
        if resp.status_code != 200:
            yield _sse("error", json.dumps({"detail": "Market service error"}))
            return
        asset = AssetSnapshot.model_validate(resp.json())
        yield _sse("market", asset.model_dump_json())

        # Don't call Gemini if the client already disconnected
        if await request.is_disconnected():
            return

        # Step 2 — pass asset directly to Service C (no second Service B call)
        try:
            ai_resp = await client.post(
                f"{settings.ai_service_url}/predict",
                json=asset.model_dump(mode="json"),
                timeout=60.0,
            )
            if ai_resp.status_code == 200:
                prediction = AIPrediction.model_validate(ai_resp.json())
                yield _sse("prediction", prediction.model_dump_json())
            else:
                yield _sse("prediction_error", json.dumps({"detail": "AI service error"}))
        except httpx.TimeoutException:
            yield _sse("prediction_error", json.dumps({"detail": "AI prediction timed out"}))
        except Exception:
            yield _sse("prediction_error", json.dumps({"detail": "AI service unavailable"}))

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
