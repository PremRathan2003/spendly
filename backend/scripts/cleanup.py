"""One-off clean-up: re-categorise bank transactions and remove demo accounts.

Dry run:  python scripts/cleanup.py
Apply:    python scripts/cleanup.py --apply
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import delete, func, select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.db import engine  # noqa: E402
from app.models import Account, MerchantRule, Transaction  # noqa: E402
from app.services.categorise import categorise  # noqa: E402

DEMO_NAMES = ["AIB Current", "Revolut", "Bank of Ireland"]
apply = "--apply" in sys.argv

with Session(engine) as db:
    # 1) Re-categorise bank transactions
    rules: dict = {}
    for r in db.scalars(select(MerchantRule)):
        rules.setdefault(r.user_id, {})[r.merchant] = r.category
    changed, before, after = 0, Counter(), Counter()
    for t in db.scalars(select(Transaction).where(Transaction.source == "bank")):
        new = categorise(t.description, float(t.amount), rules.get(t.user_id))
        before[t.category] += 1
        after[new] += 1
        if new != t.category:
            changed += 1
            t.category = new
    print(f"Bank transactions re-categorised: {changed}")
    print("  before:", dict(before.most_common()))
    print("  after: ", dict(after.most_common()))

    # 2) Demo accounts (manual only)
    demo = list(db.scalars(select(Account).where(Account.source == "manual", Account.name.in_(DEMO_NAMES))))
    ids = [a.id for a in demo]
    n_txn = db.scalar(select(func.count()).select_from(Transaction).where(Transaction.account_id.in_(ids))) if ids else 0
    print(f"Demo accounts to delete: {len(demo)} ({', '.join(a.name for a in demo)}), transactions: {n_txn}")
    if ids:
        db.execute(delete(Transaction).where(Transaction.account_id.in_(ids)))
        db.execute(delete(Account).where(Account.id.in_(ids)))

    if apply:
        db.commit()
        print("APPLIED.")
    else:
        db.rollback()
        print("Dry run only - nothing changed. Re-run with --apply.")
