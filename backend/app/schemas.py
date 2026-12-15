import datetime as dt
import uuid
from decimal import Decimal
from typing import Literal

from pydantic import model_validator, BaseModel, ConfigDict, Field, field_validator

CategoryKey = Literal[
    "groceries", "eatingOut", "transport", "rent", "bills", "subscriptions", "shopping", "income", "transfers", "other"
]


class AccountIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    type: str = Field(default="Current account", max_length=40)
    color: str = Field(default="#7C3AED", pattern=r"^#[0-9A-Fa-f]{6}$")
    opening_balance: Decimal = Decimal("0")


class AccountOut(BaseModel):
    id: uuid.UUID
    name: str
    type: str
    color: str
    source: str
    balance: float


class TxnIn(BaseModel):
    date: dt.date
    description: str = Field(min_length=1, max_length=140)
    amount: Decimal = Field(description="Negative for expenses, positive for income")
    category: CategoryKey = "other"
    account_id: uuid.UUID

    @field_validator("amount")
    @classmethod
    def not_zero(cls, v: Decimal) -> Decimal:
        if v == 0:
            raise ValueError("amount can't be 0")
        return v.quantize(Decimal("0.01"))


class TxnUpdate(BaseModel):
    date: dt.date | None = None
    description: str | None = Field(default=None, min_length=1, max_length=140)
    amount: Decimal | None = None
    category: CategoryKey | None = None
    account_id: uuid.UUID | None = None


class TxnOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    date: dt.date
    description: str
    amount: float
    category: str
    account_id: uuid.UUID
    source: str
    applied_to: int = 0  # after a category change: how many other transactions from the same merchant were updated too


class BudgetIn(BaseModel):
    monthly_limit: Decimal = Field(gt=0, le=1_000_000)


class BudgetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    category: str
    monthly_limit: float


class CategoryTotal(BaseModel):
    category: str
    amount: float


class MonthTotal(BaseModel):
    month: str  # "2026-12"
    expenses: float


class Summary(BaseModel):
    month: str
    income: float
    expenses: float
    net: float
    by_category: list[CategoryTotal]
    last_months: list[MonthTotal]


class AccountUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    type: str | None = Field(default=None, max_length=40)
    color: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class PlanIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    amount: Decimal = Field(gt=0, le=1_000_000)
    start_date: dt.date
    end_date: dt.date
    categories: list[CategoryKey] = []
    color: str = Field(default="#22C55E", pattern=r"^#[0-9A-Fa-f]{6}$")

    @model_validator(mode="after")
    def _dates(self):
        if self.end_date < self.start_date:
            raise ValueError("End date must be on or after the start date")
        if (self.end_date - self.start_date).days > 366:
            raise ValueError("A plan can be at most a year long")
        return self


class PlanOut(BaseModel):
    id: uuid.UUID
    name: str
    amount: float
    start_date: dt.date
    end_date: dt.date
    categories: list[str]
    color: str
