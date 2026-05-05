from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict


class AssetSnapshot(BaseModel):
    symbol: str
    coingecko_id: str
    name: str
    current_price: float
    price_change_24h: float
    price_change_pct_24h: float
    market_cap: float
    volume_24h: float
    high_24h: float
    low_24h: float
    last_updated: datetime


class AIPrediction(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    symbol: str
    sentiment: Literal["bullish", "bearish", "neutral"]
    summary: str
    disclaimer: str
    generated_at: datetime
    model_used: str


class MarketInsightResponse(BaseModel):
    asset: AssetSnapshot
    prediction: Optional[AIPrediction] = None
