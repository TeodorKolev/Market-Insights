from datetime import datetime
from typing import Literal
from sqlalchemy import String, DateTime
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from pydantic import BaseModel, ConfigDict


class Base(DeclarativeBase):
    pass


class PredictionCache(Base):
    __tablename__ = "prediction_cache"

    symbol: Mapped[str] = mapped_column(String, primary_key=True)
    prediction_json: Mapped[str] = mapped_column(String, nullable=False)
    generated_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)


# ── Pydantic schemas ───────────────────────────────────────────────────────────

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
    disclaimer: str = "AI-generated analysis. Not financial advice."
    generated_at: datetime
    model_used: str
