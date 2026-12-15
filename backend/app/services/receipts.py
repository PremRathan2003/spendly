"""Read a receipt photo with Claude (vision) and return the key fields as structured data.

The image is sent to Anthropic's API for this one request and is not stored by Spendly.
"""
import datetime as dt

import httpx

from ..config import settings

API = "https://api.anthropic.com/v1/messages"

TOOL = {
    "name": "save_receipt",
    "description": "Save the fields read from the receipt.",
    "input_schema": {
        "type": "object",
        "properties": {
            "is_receipt": {"type": "boolean", "description": "False if the image is not a receipt or invoice"},
            "merchant": {"type": "string", "description": "Shop or business name, short and nicely capitalised, e.g. 'Tesco'"},
            "total": {"type": "number", "description": "Final amount paid (after discounts, including VAT), as a positive number"},
            "currency": {"type": "string", "description": "ISO currency code, e.g. EUR"},
            "date": {"type": "string", "description": "Purchase date as YYYY-MM-DD, or empty if not shown"},
            "category": {"type": "string", "description": "Best matching category key from the list given"},
        },
        "required": ["is_receipt", "merchant", "total", "currency", "date", "category"],
    },
}


class ReceiptError(Exception):
    pass


def scan(image_b64: str, media_type: str, categories: dict[str, str]) -> dict:
    """categories: key -> label of the categories the user can pick from."""
    if not settings.anthropic_api_key:
        raise ReceiptError("Receipt scanning isn't set up on this server yet.")
    cat_list = "\n".join(f"- {k}: {v}" for k, v in categories.items())
    prompt = (
        "Read this receipt. Use the save_receipt tool.\n"
        f"Today is {dt.date.today().isoformat()}. If the year is missing, assume the most recent past date.\n"
        f"Pick the category key from this list only:\n{cat_list}\n"
        "If the image isn't a receipt, set is_receipt to false and fill the other fields with empty values or 0."
    )
    try:
        r = httpx.post(
            API,
            headers={
                "x-api-key": settings.anthropic_api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": settings.receipt_model,
                "max_tokens": 400,
                "tools": [TOOL],
                "tool_choice": {"type": "tool", "name": "save_receipt"},
                "messages": [{
                    "role": "user",
                    "content": [
                        {"type": "image", "source": {"type": "base64", "media_type": media_type, "data": image_b64}},
                        {"type": "text", "text": prompt},
                    ],
                }],
            },
            timeout=45,
        )
    except httpx.HTTPError as e:
        raise ReceiptError("Couldn't reach the scanning service. Try again.") from e
    if r.status_code != 200:
        raise ReceiptError("The scanning service couldn't read that image. Try a clearer photo.")
    for block in r.json().get("content", []):
        if block.get("type") == "tool_use":
            return block.get("input") or {}
    raise ReceiptError("Couldn't read that receipt. Try a clearer photo.")
