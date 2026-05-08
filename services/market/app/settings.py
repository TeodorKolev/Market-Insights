from pydantic import ConfigDict
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env")

    coingecko_api_key: str = ""
    database_url: str = "sqlite+aiosqlite:////app/data/market.db"
    cache_ttl_seconds: int = 120  # 2 minutes


settings = Settings()
