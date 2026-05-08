from pydantic import ConfigDict
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env")

    keycloak_issuer: str = "http://keycloak:8080/realms/market-insights"
    keycloak_issuer_public: str = "http://localhost:8080/realms/market-insights"
    keycloak_client_id: str = "market-insights-frontend"
    market_service_url: str = "http://market:8001"
    ai_service_url: str = "http://ai:8002"


settings = Settings()
