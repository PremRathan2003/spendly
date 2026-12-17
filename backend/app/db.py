from collections.abc import Iterator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from .config import settings
from .models import Base

engine = create_engine(settings.sqlalchemy_url, pool_pre_ping=True, pool_size=5, max_overflow=5)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    with SessionLocal() as db:
        yield db


def init_db() -> None:
    """Create tables if they don't exist, and lock them down.

    Supabase automatically exposes tables in the `public` schema through its own REST API,
    which anyone with the publishable key can call. Turning on Row Level Security with no
    policies blocks that route completely: only this backend (which connects as the database
    owner) can read or write. The app always goes through our API.
    """
    Base.metadata.create_all(engine)
    with engine.begin() as conn:
        # create_all() only creates missing tables; add columns introduced after the first run
        conn.execute(text(
            "ALTER TABLE public.accounts "
            "ADD COLUMN IF NOT EXISTS connection_id uuid REFERENCES public.bank_connections(id) ON DELETE CASCADE, "
            "ADD COLUMN IF NOT EXISTS external_id varchar(120)"
        ))
        conn.execute(text("ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false"))
        conn.execute(text("ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS labels varchar(200) NOT NULL DEFAULT ''"))
        for table in ("accounts", "transactions", "budgets", "bank_connections", "merchant_rules", "plans", "categories", "account_members"):
            conn.execute(text(f"ALTER TABLE public.{table} ENABLE ROW LEVEL SECURITY"))
