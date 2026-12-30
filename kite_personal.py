"""Single-browser Kite Personal snapshot. No persistence or trading endpoints."""

import hashlib
import json
import secrets
import threading
import time
from datetime import datetime
from urllib.parse import urlencode
from urllib.request import Request, HTTPRedirectHandler, build_opener
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Request as Incoming, HTTPException
from fastapi.responses import RedirectResponse, JSONResponse

router = APIRouter()
lock = threading.Lock()
session = {}
COOKIE = "egg_kite"
CALLBACK = "/kite/callback"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(path, key, *, form=None, token=None):
    headers = {"X-Kite-Version": "3"}
    if path == "/session/token" and form and not token:
        body = urlencode(form).encode()
    elif path in ("/portfolio/holdings", "/portfolio/positions") and token and not form:
        body = None
        headers["Authorization"] = f"token {key}:{token}"
    else:
        raise ValueError("Unsupported request")
    req = Request("https://api.kite.trade" + path, body, headers)
    with build_opener(NoRedirect()).open(req, timeout=15) as response:
        payload = json.loads(response.read(4_000_000))
    if payload["status"] != "success":
        raise ValueError()
    return payload["data"]


def snapshot(key, secret, code):
    digest = hashlib.sha256((key + code + secret).encode()).hexdigest()
    auth = request(
        "/session/token",
        key,
        form=dict(api_key=key, request_token=code, checksum=digest),
    )
    if auth["api_key"] != key or not auth["access_token"]:
        raise ValueError()
    holdings = request("/portfolio/holdings", key, token=auth["access_token"])
    positions = request("/portfolio/positions", key, token=auth["access_token"])["net"]

    def row(x):
        if type(x["quantity"]) is not int or not isinstance(x["tradingsymbol"], str):
            raise ValueError()
        return dict(
            symbol=x["tradingsymbol"],
            venue=x["exchange"],
            product=x["product"],
            quantity=x["quantity"],
            average=x["average_price"],
        )

    result = dict(
        asOf=datetime.now(ZoneInfo("Asia/Kolkata")).strftime("%d %b %Y · %H:%M IST"),
        holdings=[dict(row(x), pending=x["t1_quantity"]) for x in holdings],
        positions=[row(x) for x in positions if x["quantity"] != 0],
    )
    json.dumps(result, allow_nan=False)
    return result


def expire(sid):
    with lock:
        if session.get("sid") == sid:
            session.clear()


def schedule(sid, seconds):
    timer = threading.Timer(seconds, expire, args=(sid,))
    timer.daemon = True
    timer.start()


@router.post("/api/kite/start")
async def start(req: Incoming):
    try:
        data = await req.json()
        key, secret = data["key"].strip(), data["secret"].strip()
        if not all(
            1 <= len(x) <= 128 and x.isascii() and x.isalnum() for x in (key, secret)
        ):
            raise ValueError()
    except Exception:
        raise HTTPException(400, "Check your Kite API key and secret.") from None
    sid, state = secrets.token_urlsafe(), secrets.token_urlsafe()
    with lock:
        session.clear()
        session.update(
            sid=sid,
            state=state,
            key=key,
            secret=secret,
            deadline=time.monotonic() + 300,
        )
    schedule(sid, 300)
    query = urlencode(
        dict(v=3, api_key=key, redirect_params=urlencode(dict(state=state)))
    )
    response = JSONResponse({"url": "https://kite.zerodha.com/connect/login?" + query})
    response.set_cookie(COOKIE, sid, httponly=True, samesite="lax", max_age=2100)
    return response


@router.get(CALLBACK)
def complete(req: Incoming):
    sid = req.cookies.get(COOKIE)
    state = req.query_params.get("state", "")
    with lock:
        if (
            not sid
            or session.get("sid") != sid
            or not state
            or state != session.get("state")
            or time.monotonic() >= session["deadline"]
        ):
            return RedirectResponse("/#kite-error", 303)
        key, secret = session["key"], session["secret"]
        session.clear()
        new_sid = secrets.token_urlsafe()
        session.update(sid=new_sid)
    try:
        code = req.query_params["request_token"]
        if not code or req.query_params.get("status") != "success":
            raise ValueError()
        result = snapshot(key, secret, code)
    except Exception:
        expire(new_sid)
        return RedirectResponse("/#kite-error", 303)
    with lock:
        if session.get("sid") != new_sid:
            return RedirectResponse("/#kite-error", 303)
        session.update(result=result, deadline=time.monotonic() + 1800)
    schedule(new_sid, 1800)
    response = RedirectResponse("/#kite", 303)
    response.set_cookie(COOKIE, new_sid, httponly=True, samesite="lax", max_age=1800)
    return response


@router.post("/api/kite/view")
def view(req: Incoming):
    with lock:
        if session.get("sid") == req.cookies.get(COOKIE):
            if "result" in session and session["deadline"] > time.monotonic():
                return dict(
                    session["result"], remaining=session["deadline"] - time.monotonic()
                )
    return None


@router.post("/api/kite/clear")
def clear(req: Incoming):
    expire(req.cookies.get(COOKIE))
    response = JSONResponse(None)
    response.delete_cookie(COOKIE)
    return response
