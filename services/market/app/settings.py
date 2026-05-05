from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    coingecko_api_key: str = ""
    database_url: str = "sqlite+aiosqlite:////app/data/market.db"
    cache_ttl_seconds: int = 120  # 2 minutes

    class Config:
        env_file = ".env"


settings = Settings()
