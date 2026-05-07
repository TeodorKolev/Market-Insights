from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.1-flash-lite-preview"
    database_url: str = "sqlite+aiosqlite:////app/data/ai.db"
    cache_ttl_seconds: int = 3600  # 1 hour

    class Config:
        env_file = ".env"


settings = Settings()
