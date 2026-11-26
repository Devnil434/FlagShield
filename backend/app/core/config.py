from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "FlagShield"
    APP_ENV: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "sqlite:///./flagshield.db"

    FLAGSMITH_BASE_URL: str = "http://localhost:8010/api/v1"
    FLAGSMITH_API_TOKEN: str = ""
    FLAGSMITH_PROJECT_ID: str = ""

    CORS_ORIGINS: str = "http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()