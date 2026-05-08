from pydantic import ConfigDict
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env")

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.1-flash-lite"
    database_url: str = "sqlite+aiosqlite:////app/data/ai.db"
    cache_ttl_seconds: int = 3600  # 1 hour


settings = Settings()
