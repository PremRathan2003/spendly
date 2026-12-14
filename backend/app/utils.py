import datetime as dt


def month_range(key: str) -> tuple[dt.date, dt.date]:
    """'2026-12' → (2026-12-01, 2027-01-01)"""
    y, m = map(int, key.split("-"))
    start = dt.date(y, m, 1)
    end = dt.date(y + 1, 1, 1) if m == 12 else dt.date(y, m + 1, 1)
    return start, end


def shift_month(key: str, delta: int) -> str:
    y, m = map(int, key.split("-"))
    total = y * 12 + (m - 1) + delta
    return f"{total // 12}-{total % 12 + 1:02d}"


def this_month() -> str:
    return dt.date.today().strftime("%Y-%m")
