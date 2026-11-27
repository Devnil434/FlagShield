from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "FlagShield"
    APP_ENV: str = "development"
    DEBUG: bool = True

    @field_validator("DEBUG", mode="before")
    @classmethod
    def parse_debug(cls, v):
        if isinstance(v, str):
            if v.lower() in ("release", "prod", "production", "false", "0", "no", "off"):
                return False
            if v.lower() in ("debug", "dev", "development", "true", "1", "yes", "on"):
                return True
        return bool(v)

    DATABASE_URL: str = "sqlite:///./flagshield.db"

    FLAGSMITH_BASE_URL: str = "http://localhost:8010/api/v1"
    FLAGSMITH_API_TOKEN: str = ""
    FLAGSMITH_PROJECT_ID: str = ""

    CORS_ORIGINS: str = "http://localhost:3000"

    PROMETHEUS_BASE_URL: str = "http://localhost:9090"
    METRICS_WINDOW_MINUTES: int = 2
    ERROR_RATE_THRESHOLD: float = 0.05
    LATENCY_P95_THRESHOLD_SECONDS: float = 0.5
    MIN_REQUESTS: int = 20

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
