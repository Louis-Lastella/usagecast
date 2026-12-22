"""Usagecast backend for Hermes, mounted at /api/plugins/usagecast/.

Forwards exactly one Usagecast endpoint (/api/summary), so the desktop app gets the data through
the Hermes backend it is already connected to and never needs its own route to Usagecast.
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request

from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter()
TIMEOUT = 5


def fetch_summary() -> tuple[int, dict]:
    """(status, body): Usagecast's summary, or 502 with a short reason."""
    base = os.environ.get("USAGECAST_URL", "http://127.0.0.1:7681").rstrip("/")
    try:
        with urllib.request.urlopen(base + "/api/summary", timeout=TIMEOUT) as r:
            data = json.load(r)
    except urllib.error.HTTPError as e:
        return 502, {"error": f"Usagecast answered {e.code}"}
    except (OSError, ValueError) as e:
        return 502, {"error": f"Usagecast not reachable: {type(e).__name__}"}
    if not isinstance(data, dict):
        return 502, {"error": "Usagecast sent no summary"}
    public = os.environ.get("USAGECAST_PUBLIC_URL", "").strip()
    if public.startswith(("https://", "http://")):
        data["dashboard_url"] = public
    return 200, data


@router.get("/summary")
def summary():
    status, body = fetch_summary()
    return JSONResponse(body, status_code=status, headers={"Cache-Control": "no-store"})
