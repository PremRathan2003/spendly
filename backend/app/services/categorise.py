"""Turns a bank transaction into one of Spendly's categories.

Order: 1) the user's own rules (learned when they recategorise a merchant)
       2) top-ups / transfers / payments to people  →  "transfers" (excluded from income & spending)
       3) merchant keywords
       4) anything else incoming → "income", outgoing → "other"
"""
import re

KEYWORDS = {
    "groceries": ["tesco", "lidl", "aldi", "dunnes", "supervalu", "centra", "spar", "londis", "mace", "costcutter",
                  "sainsbury", "asda", "iceland", "polonez", "asia market", "oriental", "grocer", "butcher"],
    "eatingOut": ["deliveroo", "just eat", "justeat", "uber eats", "mcdonald", "burger king", "kfc", "subway", "nando",
                  "supermac", "starbucks", "costa", "insomnia", "butlers", "cafe", "coffee", "restaurant", "takeaway",
                  "pizza", "burger", "spice", "dosa", "curry", "kebab", "chipper", "lilians", "coca cola", "cocacola",
                  "vending", "nyx*", "nya*", " bar ", "bar dubh"],
    "transport": ["leap", "dublin bus", "irish rail", "luas", "citylink", "aircoach", "bus eireann", "go-ahead", "uber",
                  "bolt", "freenow", "free now", "gocar", "yuko", "circle k", "applegreen", "maxol", "texaco", "topaz",
                  "eflow", "toll", "northlink", "m50", "parking", "apcoa", "airport travel", "dub cloud", "mechanic",
                  "nct", "ryanair", "aer lingus", "car park", "etihad", "emirates", "british airways", "qatar",
                  "airline", "booking.com"],
    "rent": ["rent", "landlord", "letting", "residential", "property management", "management company", " management"],
    "bills": ["electric ireland", "bord gais", "energia", "sse airtricity", "flogas", "pinergy", "eir", "vodafone", "three",
              "virgin media", "sky ireland", "gomo", "48 months", "tesco mobile", "insurance", "vhi", "laya", "irish life",
              "aa ireland", "an post", "revenue", "motor tax", "tv licence", "utility"],
    "subscriptions": ["netflix", "spotify", "apple.com", "icloud", "disney", "prime video", "amazon prime", "youtube",
                      "anthropic", "claude", "openai", "chatgpt", "google one", "microsoft", "adobe", "gym", "flyefit",
                      "linkedin", "patreon", "duolingo"],
    "shopping": ["amazon", "penneys", "primark", "zara", "h&m", "boots", "argos", "ikea", "smyths", "currys", "harvey norman",
                 "tk maxx", "dealz", "euro giant", "mr price", "wh smith", "whsmith", "easons", "theworks", "the works",
                 "digital books", "shop", "store", "outlet", "superdry", "new balance", "nike", "adidas",
                 "jd sports", "guess", "river island"],
}

TRANSFER_HINTS = ["top-up", "top up", "topup", "transfer", "taptap", "wise", "remitly", "western union", "moneygram",
                  "revolut", "to savings", "from savings", "exchanged to", "payment from", "sent from"]

# words that mean "this is a business", so it's not a payment to a person
BUSINESS_WORDS = {"ltd", "limited", "llc", "inc", "plc", "co", "company", "group", "shop", "store", "stores", "ireland",
                  "irish", "dublin", "cafe", "restaurant", "bar", "pub", "hotel", "services", "management", "park", "airport",
                  "travel", "books", "toll", "bridge", "department", "justice", "council", "archdiocese", "church", "digital",
                  "pay", "by", "the", "and", "market", "foods", "food", "kitchen", "garage", "motors", "centre", "center",
                  "house", "bank", "insurance", "pharmacy", "clinic", "school", "college", "university", "club", "studio"}


def normalise(description: str) -> str:
    """'NYX*ALAWLOR 1234' → 'nyx alawlor' : used as the merchant key for learned rules."""
    d = re.sub(r"[\d*#]+", " ", description.lower())
    return re.sub(r"\s+", " ", d).strip()


def looks_like_person(description: str) -> bool:
    if re.search(r"[\d*@/&.,]", description):
        return False
    words = description.split()
    if not 2 <= len(words) <= 5:
        return False
    if any(w.lower() in BUSINESS_WORDS for w in words):
        return False
    return all(w.replace("-", "").replace("'", "").isalpha() for w in words)


def categorise(description: str, amount: float, rules: dict[str, str] | None = None) -> str:
    key = normalise(description)
    if rules and key in rules:
        return rules[key]
    text = description.lower()
    if any(h in text for h in TRANSFER_HINTS):
        return "transfers"
    for category, words in KEYWORDS.items():
        if any(w in text for w in words):
            return category  # (incoming money from a merchant is usually a refund: keep the merchant's category)
    if looks_like_person(description):
        return "transfers"
    return "income" if amount > 0 else "other"
