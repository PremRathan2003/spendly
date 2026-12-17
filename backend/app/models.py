import datetime as dt
import uuid
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Index, Numeric, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class BankConnection(Base):
    """One login to one bank via TrueLayer. Tokens are stored encrypted."""
    __tablename__ = "bank_connections"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), index=True)
    provider_id: Mapped[str] = mapped_column(String(80), default="")
    provider_name: Mapped[str] = mapped_column(String(120), default="Bank")
    access_token_enc: Mapped[str] = mapped_column(Text)
    refresh_token_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    expires_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    last_synced_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Account(Base):
    __tablename__ = "accounts"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), index=True)  # Supabase user id
    name: Mapped[str] = mapped_column(String(80))
    type: Mapped[str] = mapped_column(String(40), default="Current account")
    color: Mapped[str] = mapped_column(String(9), default="#7C3AED")
    # balance = opening_balance + sum of this account's transactions
    opening_balance: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0"))
    source: Mapped[str] = mapped_column(String(10), default="manual")  # manual | bank
    is_demo: Mapped[bool] = mapped_column(default=False, server_default="false")  # created by "Try sample data"
    connection_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("bank_connections.id", ondelete="CASCADE"), nullable=True
    )
    external_id: Mapped[str | None] = mapped_column(String(120), nullable=True)  # bank's account id
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"))
    date: Mapped[dt.date] = mapped_column(Date)
    description: Mapped[str] = mapped_column(String(140))
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))  # negative = expense
    category: Mapped[str] = mapped_column(String(20), default="other")
    source: Mapped[str] = mapped_column(String(10), default="manual")  # manual | bank
    is_demo: Mapped[bool] = mapped_column(default=False, server_default="false")  # created by "Try sample data"
    external_id: Mapped[str | None] = mapped_column(String(120), nullable=True)  # bank's id, for de-duplication
    labels: Mapped[str] = mapped_column(String(200), default="", server_default="")  # comma-separated tags
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        Index("ix_transactions_user_date", "user_id", "date"),
        UniqueConstraint("account_id", "external_id", name="uq_transactions_external"),
    )


class Budget(Base):
    __tablename__ = "budgets"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), index=True)
    category: Mapped[str] = mapped_column(String(20))
    monthly_limit: Mapped[Decimal] = mapped_column(Numeric(12, 2))

    __table_args__ = (UniqueConstraint("user_id", "category", name="uq_budgets_user_category"),)


class MerchantRule(Base):
    """Learned from the user: 'transactions from this merchant belong in this category'."""
    __tablename__ = "merchant_rules"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), index=True)
    merchant: Mapped[str] = mapped_column(String(140))  # normalised description
    category: Mapped[str] = mapped_column(String(20))

    __table_args__ = (UniqueConstraint("user_id", "merchant", name="uq_merchant_rules_user_merchant"),)


class Plan(Base):
    """A one-off spending plan, e.g. "Spain trip": an amount to spend between two dates."""
    __tablename__ = "plans"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), index=True)
    name: Mapped[str] = mapped_column(String(80))
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    start_date: Mapped[dt.date] = mapped_column(Date)
    end_date: Mapped[dt.date] = mapped_column(Date)
    categories: Mapped[str] = mapped_column(String(300), default="")  # comma-separated; empty = all spending
    color: Mapped[str] = mapped_column(String(9), default="#22C55E")
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Category(Base):
    """A category the user made themselves (on top of the built-in ones)."""
    __tablename__ = "categories"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), index=True)
    key: Mapped[str] = mapped_column(String(20), unique=True)  # c_xxxxxxxx, stored on transactions
    label: Mapped[str] = mapped_column(String(30))
    icon: Mapped[str] = mapped_column(String(20), default="tag")
    color: Mapped[str] = mapped_column(String(9), default="#8B5CF6")
    kind: Mapped[str] = mapped_column(String(10), default="expense")  # expense | income
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AccountMember(Base):
    """Who a (manual) wallet is shared with. The owner gets a row too once sharing starts.

    status: pending (invited by email, not accepted yet) | active.
    """
    __tablename__ = "account_members"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    email: Mapped[str] = mapped_column(String(254), index=True)  # lowercase
    user_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True, index=True)
    role: Mapped[str] = mapped_column(String(10), default="member")  # owner | member
    status: Mapped[str] = mapped_column(String(10), default="pending")  # pending | active
    invited_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (UniqueConstraint("account_id", "email", name="uq_account_members_account_email"),)
