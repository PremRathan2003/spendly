import datetime as dt
import hashlib
from decimal import Decimal

from cryptography.fernet import InvalidToken
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..models import Account, BankConnection, MerchantRule, Transaction
from . import enablebanking as eb
from .categorise import categorise
from .crypto import decrypt

BANK_COLORS = ["#0EA5E9", "#7C3AED", "#F97316", "#14B8A6", "#EC4899"]
BALANCE_PREFERENCE = ["CLBD", "ITAV", "CLAV", "XPCD", "ITBD", "OPBD"]  # booked/available balances first


def session_id(conn: BankConnection) -> str:
    if conn.expires_at <= dt.datetime.now(dt.timezone.utc):
        raise RuntimeError("Bank access expired. Please reconnect this bank.")
    try:
        return decrypt(conn.access_token_enc)
    except InvalidToken:  # encryption key was rotated since this bank was connected
        raise RuntimeError("Please reconnect this bank.") from None


def _pick_balance(items: list[dict]) -> Decimal | None:
    if not items:
        return None
    ranked = sorted(items, key=lambda b: BALANCE_PREFERENCE.index(b.get("balance_type"))
                    if b.get("balance_type") in BALANCE_PREFERENCE else 99)
    return Decimal(str(ranked[0]["balance_amount"]["amount"]))


def _txn_fields(t: dict) -> tuple[str, dt.date, Decimal, str]:
    raw = abs(Decimal(str(t["transaction_amount"]["amount"])))
    is_debit = t.get("credit_debit_indicator") == "DBIT"
    amount = -raw if is_debit else raw
    counterparty = (t.get("creditor") if is_debit else t.get("debtor")) or {}
    remittance = " ".join(t.get("remittance_information") or [])
    desc = (counterparty.get("name") or remittance or t.get("note") or "Bank transaction").strip()[:140]
    day = dt.date.fromisoformat(t.get("booking_date") or t.get("value_date") or t.get("transaction_date"))
    ext = t.get("transaction_id") or t.get("entry_reference") or hashlib.sha1(
        f"{day}|{amount}|{desc}|{remittance}".encode()).hexdigest()
    return ext[:120], day, amount, desc


def sync_connection(db: Session, conn: BankConnection, days: int = 90) -> int:
    """Pull accounts, balances and recent transactions for one bank. Returns how many new transactions were saved."""
    sid = session_id(conn)
    uids = eb.get_session(sid).get("accounts", [])
    rules = dict(db.execute(select(MerchantRule.merchant, MerchantRule.category).where(MerchantRule.user_id == conn.user_id)).all())
    since = dt.date.today() - dt.timedelta(days=days)
    new_count = 0

    for i, uid in enumerate(uids):
        uid = uid if isinstance(uid, str) else uid.get("uid")
        acc = db.scalar(select(Account).where(Account.connection_id == conn.id, Account.external_id == uid))
        if acc is None:
            d = eb.account_details(uid)
            iban = (d.get("account_id") or {}).get("iban") or ""
            acc = Account(
                user_id=conn.user_id, connection_id=conn.id, external_id=uid, source="bank",
                name=(d.get("product") or d.get("details") or conn.provider_name)[:60] + (f" ••{iban[-4:]}" if iban else ""),
                type="Current account" if d.get("cash_account_type") in (None, "CACC") else str(d["cash_account_type"]).title(),
                color=BANK_COLORS[i % len(BANK_COLORS)],
            )
            db.add(acc)
            db.flush()

        seen = set(db.scalars(select(Transaction.external_id).where(Transaction.account_id == acc.id)))
        for t in eb.transactions(uid, since):
            if t.get("status") == "PDNG":
                continue  # pending: wait until it's booked so it doesn't appear twice
            ext, day, amount, desc = _txn_fields(t)
            if ext in seen:
                continue
            seen.add(ext)
            db.add(Transaction(user_id=conn.user_id, account_id=acc.id, external_id=ext, source="bank",
                               date=day, description=desc, amount=amount, category=categorise(desc, float(amount), rules)))
            new_count += 1
        db.flush()

        # make Spendly's balance (opening + all transactions) match what the bank reports right now
        current = _pick_balance(eb.balances(uid))
        if current is not None:
            total = db.scalar(select(func.coalesce(func.sum(Transaction.amount), 0)).where(Transaction.account_id == acc.id))
            acc.opening_balance = current - Decimal(total)

    conn.last_synced_at = dt.datetime.now(dt.timezone.utc)
    db.commit()
    return new_count
