import os
from pathlib import Path
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
_ENV_PATH = _BACKEND_DIR / ".env"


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
    FLAGSMITH_PROJECT_ID: str = "1"
    FLAGSMITH_ENVIRONMENT_ID: str = ""
    FLAGSMITH_MANAGEMENT_BASE_URL: str = "http://localhost:8010/api/v1"
    FLAGSMITH_MANAGEMENT_TOKEN: str = ""
    FLAGSMITH_FEATURESTATE_ID: str = ""
    MONITORED_FLAG_KEY: str = "new_payment_engine"
    MONITORED_SERVICE: str = "Payment Service"
    MONITOR_INTERVAL_SECONDS: int = 10
    CORRELATION_WINDOW_SECONDS: int = 300
    ANOMALY_CONFIRMATIONS: int = 2
    RECOVERY_CONFIRMATIONS: int = 3
    ENABLE_MONITORING_WORKER: bool = False
    ENABLE_ROLLBACK: bool = False
    REMEDIATION_APPROVAL_KEY: str = ""

    CORS_ORIGINS: str = "http://localhost:3000"

    PROMETHEUS_BASE_URL: str = "http://localhost:9090"
    METRICS_WINDOW_MINUTES: int = 2
    ERROR_RATE_THRESHOLD: float = 0.05
    LATENCY_P95_THRESHOLD_SECONDS: float = 0.5
    MIN_REQUESTS: int = 20

    @model_validator(mode="after")
    def sync_tokens(self):
        if not self.FLAGSMITH_MANAGEMENT_TOKEN and self.FLAGSMITH_API_TOKEN:
            self.FLAGSMITH_MANAGEMENT_TOKEN = self.FLAGSMITH_API_TOKEN
        if not self.FLAGSMITH_API_TOKEN and self.FLAGSMITH_MANAGEMENT_TOKEN:
            self.FLAGSMITH_API_TOKEN = self.FLAGSMITH_MANAGEMENT_TOKEN
        return self

    model_config = SettingsConfigDict(
        env_file=(str(_ENV_PATH), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
