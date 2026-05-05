from datetime import datetime
from sqlalchemy import String, DateTime
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from pydantic import BaseModel


class Base(DeclarativeBase):
    pass


class MarketCache(Base):
    __tablename__ = "market_cache"

    symbol: Mapped[str] = mapped_column(String, primary_key=True)
    data_json: Mapped[str] = mapped_column(String, nullable=False)
    fetched_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)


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
