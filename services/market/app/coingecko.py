from datetime import datetime, timezone
import httpx
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception
from .models import AssetSnapshot
from .settings import settings

BASE_URL = "https://api.coingecko.com/api/v3"


def _make_client() -> httpx.AsyncClient:
    headers = {}
    if settings.coingecko_api_key:
        headers["x-cg-demo-api-key"] = settings.coingecko_api_key
    return httpx.AsyncClient(
        base_url=BASE_URL,
        headers=headers,
        timeout=httpx.Timeout(10.0),
    )


def _is_retryable(exc: BaseException) -> bool:
    if isinstance(exc, httpx.TimeoutException):
        return True
    if isinstance(exc, httpx.HTTPStatusError):
        return exc.response.status_code in (429, 500, 502, 503, 504)
    return False


@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=1, max=8),
    retry=retry_if_exception(_is_retryable),
)
async def _search_coin_id(client: httpx.AsyncClient, query: str) -> str:
    resp = await client.get("/search", params={"query": query})
    resp.raise_for_status()
    data = resp.json()
    coins = data.get("coins", [])
    if not coins:
        raise ValueError(f"No coin found for query: {query}")
    # Prefer exact ticker match, else first result
    query_upper = query.upper()
    for coin in coins:
        if coin.get("symbol", "").upper() == query_upper:
            return coin["id"]
    return coins[0]["id"]


@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=1, max=8),
    retry=retry_if_exception(_is_retryable),
)
async def _fetch_market_data(client: httpx.AsyncClient, coin_id: str) -> dict:
    resp = await client.get(
        "/coins/markets",
        params={
            "vs_currency": "usd",
            "ids": coin_id,
            "price_change_percentage": "24h",
        },
    )
    resp.raise_for_status()
    data = resp.json()
    if not data:
        raise ValueError(f"No market data returned for coin id: {coin_id}")
    return data[0]


def _normalize(raw: dict) -> AssetSnapshot:
    return AssetSnapshot(
        symbol=raw.get("symbol", "").upper(),
        coingecko_id=raw["id"],
        name=raw["name"],
        current_price=raw.get("current_price") or 0.0,
        price_change_24h=raw.get("price_change_24h") or 0.0,
        price_change_pct_24h=raw.get("price_change_percentage_24h") or 0.0,
        market_cap=raw.get("market_cap") or 0.0,
        volume_24h=raw.get("total_volume") or 0.0,
        high_24h=raw.get("high_24h") or 0.0,
        low_24h=raw.get("low_24h") or 0.0,
        last_updated=datetime.now(timezone.utc),
    )


async def fetch_asset(symbol: str) -> AssetSnapshot:
    async with _make_client() as client:
        coin_id = await _search_coin_id(client, symbol)
        raw = await _fetch_market_data(client, coin_id)
        return _normalize(raw)
