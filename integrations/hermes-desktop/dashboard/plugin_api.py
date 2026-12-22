"""Usagecast backend for Hermes, mounted at /api/plugins/usagecast/.

Forwards Usagecast's summary, its read-only pages as content (?embed=1) and its stylesheet, so the desktop app gets
everything through the Hermes backend it is already connected to and never needs its own route to Usagecast.
"""
from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.request
from urllib.parse import parse_qsl, quote, unquote, urlencode, urlsplit

from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter()
TIMEOUT = 5
PAGE_TIMEOUT = 60   # a cold page (first load after a restart) can take half a minute
READ_PAGES = re.compile(r"/(|history|details|sessions|projects|s/[^/]+)")   # never settings: those write


def _get(path: str, timeout: float = TIMEOUT) -> tuple[int, bytes | str]:
    """(200, raw body) from Usagecast, or (502, short reason)."""
    base = os.environ.get("USAGECAST_URL", "http://127.0.0.1:7681").rstrip("/")
    try:
        with urllib.request.urlopen(base + path, timeout=timeout) as r:
            return 200, r.read()
    except urllib.error.HTTPError as e:
        return 502, f"Usagecast answered {e.code}"
    except OSError as e:
        return 502, f"Usagecast not reachable: {type(e).__name__}"


def _json(path: str, timeout: float = TIMEOUT) -> tuple[int, dict]:
    status, raw = _get(path, timeout)
    if status != 200:
        return status, {"error": raw}
    try:
        data = json.loads(raw)
    except ValueError:
        data = None
    return (200, data) if isinstance(data, dict) else (502, {"error": "Usagecast sent no JSON object"})


def fetch_summary() -> tuple[int, dict]:
    """(status, body): Usagecast's summary, or 502 with a short reason."""
    status, data = _json("/api/summary")
    if status == 200:
        public = os.environ.get("USAGECAST_PUBLIC_URL", "").strip()
        if public.startswith(("https://", "http://")):
            data["dashboard_url"] = public
    return status, data


def fetch_page(u: str, lang: str = "") -> tuple[int, dict]:
    """One read-only page as {title, sub, body, nav, periods, ...}; u is the dashboard's own link (path?query)."""
    parts = urlsplit(u or "/")
    path = unquote(parts.path)
    if parts.scheme or parts.netloc or not READ_PAGES.fullmatch(path):
        return 400, {"error": "not a Usagecast page"}
    q = [(k, v) for k, v in parse_qsl(parts.query) if k not in ("embed", "lang")] + [("embed", "1")]
    if re.fullmatch(r"[a-z]{2}", lang or ""):
        q.append(("lang", lang))
    return _json(quote(path) + "?" + urlencode(q), PAGE_TIMEOUT)


def fetch_style() -> tuple[int, dict]:
    status, raw = _get("/style.css")
    return (200, {"css": raw.decode("utf-8", "replace")}) if status == 200 else (status, {"error": raw})


def _reply(status: int, body: dict) -> JSONResponse:
    return JSONResponse(body, status_code=status, headers={"Cache-Control": "no-store"})


@router.get("/summary")
def summary():
    return _reply(*fetch_summary())


@router.get("/page")
def page(u: str = "/", lang: str = ""):
    return _reply(*fetch_page(u, lang))


@router.get("/style")
def style():
    return _reply(*fetch_style())
