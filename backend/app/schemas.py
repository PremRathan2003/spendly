import datetime as dt
import uuid
from decimal import Decimal
import re
from typing import Annotated, Literal

from pydantic import AfterValidator, model_validator, BaseModel, ConfigDict, Field, field_validator

BUILTIN_CATEGORIES = (
    "groceries", "eatingOut", "transport", "rent", "bills", "subscriptions", "shopping", "income", "transfers", "other"
)
CUSTOM_KEY = re.compile(r"^c_[0-9a-f]{8}$")  # user-made categories get keys like c_1a2b3c4d


def _check_category(v: str) -> str:
    if v in BUILTIN_CATEGORIES or CUSTOM_KEY.match(v):
        return v
    raise ValueError("Unknown category")


# A built-in category, or one of the user's own (ownership is checked in the routers).
CategoryKey = Annotated[str, AfterValidator(_check_category)]
LABEL = re.compile(r"^[a-z0-9][a-z0-9 _-]{0,23}$")


def _clean_labels(v: list[str] | None) -> list[str] | None:
    """Labels are short, lowercase tags like 'work' or 'spain trip'. Max 5 per transaction."""
    if v is None:
        return None
    out: list[str] = []
    for raw in v:
        lab = raw.strip().lstrip("#").lower()
        if not lab:
            continue
        if not LABEL.match(lab):
            raise ValueError(f"Label '{raw}' must be 1–24 letters, numbers, spaces, - or _")
        if lab not in out:
            out.append(lab)
    if len(out) > 5:
        raise ValueError("At most 5 labels per transaction")
    return out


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
    role: str = "owner"  # owner | member (a shared wallet someone else owns)
    members: int = 0     # people in the wallet when shared (0 = not shared)
    is_demo: bool = False


class TxnIn(BaseModel):
    date: dt.date
    description: str = Field(min_length=1, max_length=140)
    amount: Decimal = Field(description="Negative for expenses, positive for income")
    category: CategoryKey = "other"
    account_id: uuid.UUID
    labels: Annotated[list[str], AfterValidator(_clean_labels)] = []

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
    labels: Annotated[list[str] | None, AfterValidator(_clean_labels)] = None


class TxnOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    date: dt.date
    description: str
    amount: float
    category: str
    account_id: uuid.UUID
    source: str
    labels: list[str] = []
    author: str | None = None  # who added it, when someone else added it to a shared wallet
    applied_to: int = 0  # after a category change: how many other transactions from the same merchant were updated too

    @field_validator("labels", mode="before")
    @classmethod
    def _split(cls, v):
        return [x for x in v.split(",") if x] if isinstance(v, str) else (v or [])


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


ICONS = Literal[
    "tag", "heart", "gift", "plane", "car", "fuel", "coffee", "beer", "dumbbell", "graduation", "baby", "paw",
    "gamepad", "music", "book", "shirt", "scissors", "pill", "home", "wrench", "phone", "briefcase", "piggy", "sparkles",
]


class CategoryIn(BaseModel):
    label: str = Field(min_length=1, max_length=30)
    icon: ICONS = "tag"
    color: str = Field(default="#8B5CF6", pattern=r"^#[0-9A-Fa-f]{6}$")
    kind: Literal["expense", "income"] = "expense"


class CategoryUpdate(BaseModel):
    label: str | None = Field(default=None, min_length=1, max_length=30)
    icon: ICONS | None = None
    color: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    key: str
    label: str
    icon: str
    color: str
    kind: str
    mine: bool = True  # False = someone else's category, seen on a shared wallet
