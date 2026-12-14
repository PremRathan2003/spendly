"""Turns a bank transaction into one of Spendly's categories."""

KEYWORDS = {
    "groceries": ["tesco", "lidl", "aldi", "dunnes", "supervalu", "centra", "spar", "sainsbury", "asda", "grocer"],
    "eatingOut": ["deliveroo", "just eat", "mcdonald", "starbucks", "costa", "supermac", "restaurant", "cafe", "pizza", "burger"],
    "transport": ["leap", "dublin bus", "irish rail", "luas", "uber", "bolt", "freenow", "circle k", "applegreen", "maxol", "tfl", "parking"],
    "rent": ["rent", "landlord", "letting"],
    "bills": ["electric ireland", "bord gais", "energia", "sse", "eir", "vodafone", "three", "virgin media", "insurance", "utility"],
    "subscriptions": ["netflix", "spotify", "apple.com", "icloud", "disney", "prime video", "youtube", "chatgpt", "gym"],
    "shopping": ["amazon", "penneys", "primark", "zara", "h&m", "boots", "argos", "ikea", "smyths", "currys"],
}

# TrueLayer's own top-level classification → ours
CLASSIFICATION = {
    "groceries": "groceries",
    "food & dining": "eatingOut",
    "auto & transport": "transport",
    "travel": "transport",
    "bills and utilities": "bills",
    "home": "rent",
    "shopping": "shopping",
    "entertainment": "subscriptions",
}


def categorise(description: str, amount: float, classification: list[str] | None = None) -> str:
    if amount > 0:
        return "income"
    text = description.lower()
    for category, words in KEYWORDS.items():
        if any(w in text for w in words):
            return category
    for label in classification or []:
        if label.lower() in CLASSIFICATION:
            return CLASSIFICATION[label.lower()]
    return "other"
