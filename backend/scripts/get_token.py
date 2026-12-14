"""Log in with your Spendly email + password and print an access token for testing the API in /docs.

Run from the backend folder:  python scripts/get_token.py
Your password is typed hidden and is only sent to your own Supabase project.
"""
import getpass
import sys
from pathlib import Path

import httpx

env = {}
for line in (Path(__file__).resolve().parent.parent / ".env").read_text().splitlines():
    if "=" in line and not line.strip().startswith("#"):
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()

url, key = env.get("SUPABASE_URL"), env.get("SUPABASE_PUBLISHABLE_KEY")
if not url or not key:
    sys.exit("Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to backend/.env first.")

email = input("Email: ").strip()
password = getpass.getpass("Password (hidden): ")
r = httpx.post(f"{url}/auth/v1/token?grant_type=password", headers={"apikey": key},
               json={"email": email, "password": password}, timeout=15)
if r.status_code != 200:
    sys.exit(f"Login failed: {r.json().get('msg') or r.json().get('error_description') or r.text}")
print("\nYour access token (valid ~1 hour). Paste it into the Authorize box at http://localhost:8000/docs:\n")
print(r.json()["access_token"])
