from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import init_db
from .routers import accounts, banks, budgets, categories, me, plans, receipts, sharing, summary, transactions


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()  # creates tables on first run
    yield


app = FastAPI(title="Spendly API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    # also allow: the Expo web dev server on your Wi-Fi address, and Vercel preview deploys of *your* project only
    allow_origin_regex=(
        r"^(http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?"
        r"|https://spendly-mobile-[a-z0-9-]+-premrathan2003s-projects\.vercel\.app)$"
    ),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}


for r in (me.router, accounts.router, transactions.router, budgets.router, plans.router, categories.router, receipts.router, sharing.router, summary.router, banks.router):
    app.include_router(r)
