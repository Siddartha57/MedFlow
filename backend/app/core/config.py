from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "MedFlow AI"
    openai_api_key: str | None = None
    openai_model: str = "gpt-4o-mini"
    openai_fallback_model: str | None = "gpt-4o-mini"
    database_url: str = "postgresql+psycopg://username:password@localhost/medflow"
    smtp_email: str | None = None
    smtp_password: str | None = None
    jwt_secret_key: str = "change_me"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60
    otp_expire_minutes: int = 10
    upload_dir: str = "backend/uploads/reports"
    generated_dir: str = "backend/generated/prescriptions"
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    model_config = SettingsConfigDict(
        env_file=(".env", "backend/.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
