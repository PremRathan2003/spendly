from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    supabase_url: str
    supabase_jwt_secret: str | None = None
    supabase_secret_key: str | None = None  # sb_secret_… : only used to delete a user's login when they delete their account
    cors_origins: str = "http://localhost:8081"

    # Open Banking via Enable Banking. Leave empty and the /banks endpoints say "not configured".
    enablebanking_app_id: str | None = None
    enablebanking_key_path: str = ""  # path to the .pem private key downloaded when you registered the app (local dev)
    enablebanking_private_key: str | None = None  # OR the key itself (on servers like Render, where there's no file)
    enablebanking_redirect_uri: str = "http://localhost:8000/banks/callback"
    bank_country: str = "IE"
    app_urls: str = ""  # comma-separated web app URLs (e.g. https://spendly.vercel.app) allowed as bank return pages
    app_secret: str | None = None  # signs the short-lived "state" value in the bank login flow
    token_key: str | None = None  # Fernet key that encrypts bank session ids in the database
    anthropic_api_key: str | None = None  # for receipt scanning (Claude vision); scanning is off without it
    receipt_model: str = "claude-haiku-5-5"
    receipt_daily_limit: int = 30  # scans per user per day, to keep costs predictable

    @property
    def banks_ready(self) -> bool:
        return bool(self.enablebanking_app_id and (self.enablebanking_key_path or self.enablebanking_private_key)
                    and self.app_secret and self.token_key)

    @property
    def sqlalchemy_url(self) -> str:
        """Supabase gives 'postgresql://...'; SQLAlchemy needs to know to use the psycopg 3 driver."""
        url = self.database_url.strip().strip('"').strip("'")
        if url.startswith("DATABASE_URL="):  # pasted the whole .env line by mistake
            url = url[len("DATABASE_URL="):]
        if not url.startswith(("postgres://", "postgresql://", "postgresql+psycopg://")):
            # never print the value itself: it contains the database password
            raise RuntimeError(
                f"DATABASE_URL doesn't look like a Postgres connection string "
                f"(length {len(url)}, starts with {url[:11]!r}). Paste the Session pooler URI from Supabase → Connect."
            )
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://"):]
        return url


settings = Settings()
