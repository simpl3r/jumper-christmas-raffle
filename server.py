#!/usr/bin/env python3
"""
Lightweight local server for Jumper Christmas Raffle Calculator.
Serves static files, proxies /api/jumper-pass/<wallet>, and provides
local /api/track + /api/stats parity for testing analytics before Vercel deploy.
"""

import hmac
import json
import os
import re
import threading
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8080"))
DIR = os.path.dirname(os.path.abspath(__file__))
STATS_FILE = os.path.join(DIR, ".local_stats.json")
ADMIN_TOKEN = os.environ.get("STATS_ADMIN_TOKEN", "")
ADDR_RE = re.compile(r"^/api/jumper-pass/(0x[a-fA-F0-9]{40})$")
WALLET_RE = re.compile(r"^0x[a-fA-F0-9]{40}$")
STATS_LOCK = threading.Lock()


def _load_stats() -> dict:
    if not os.path.exists(STATS_FILE):
        return {"totalChecks": 0, "daily": {}, "wallets": {}, "recentChecks": []}
    try:
        with open(STATS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"totalChecks": 0, "daily": {}, "wallets": {}, "recentChecks": []}


def _save_stats(data: dict) -> None:
    tmp = STATS_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp, STATS_FILE)


class RaffleHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def _send_json(self, status: int, payload: dict, extra_headers=None):
        body = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/stats":
            self._handle_get_stats(parsed.query)
            return

        match = ADDR_RE.match(parsed.path)
        if match:
            self._proxy_jumper_pass(match.group(1))
            return

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/track":
            self._handle_track()
            return
        self._send_json(404, {"error": "Not found"})

    def _handle_track(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        raw_body = self.rfile.read(min(length, 65536))
        try:
            body = json.loads(raw_body.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        wallet = str(body.get("wallet", "")).strip()
        if not WALLET_RE.match(wallet):
            self._send_json(400, {"error": "Invalid EVM wallet address"})
            return

        now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        day_key = now_iso[:10]
        w_low = wallet.lower()
        raw = body.get("rawVolumeUsd") or {}

        def _num(v):
            try:
                f = float(v)
                return round(f, 2) if f >= 0 else 0.0
            except Exception:
                return 0.0

        with STATS_LOCK:
            data = _load_stats()
            data["totalChecks"] = int(data.get("totalChecks", 0)) + 1
            data.setdefault("daily", {})[day_key] = int(data.get("daily", {}).get(day_key, 0)) + 1

            prev = data.setdefault("wallets", {}).get(w_low, {})
            checks_count = int(prev.get("checksCount", 0)) + 1
            snapshot = {
                "wallet": wallet,
                "checksCount": checks_count,
                "lastCheckedAt": now_iso,
                "rawVolumeUsd": {
                    "stable": _num(raw.get("stable")),
                    "nonStable": _num(raw.get("nonStable")),
                    "rwa": _num(raw.get("rwa")),
                    "total": _num(raw.get("total")),
                },
                "eligibleVolumeUsd": _num(body.get("eligibleVolumeUsd")),
                "multiplier": int(body.get("multiplier") or 0),
                "eligibleTxCount": int(body.get("eligibleTxCount") or 0),
                "totalTxCount": int(body.get("totalTxCount") or 0),
                "lang": "ru" if body.get("lang") == "ru" else "en",
            }
            data["wallets"][w_low] = snapshot

            event = {
                "checkedAt": now_iso,
                "wallet": wallet,
                "eligibleVolumeUsd": snapshot["eligibleVolumeUsd"],
                "multiplier": snapshot["multiplier"],
                "rawVolumeUsd": snapshot["rawVolumeUsd"],
                "eligibleTxCount": snapshot["eligibleTxCount"],
                "lang": snapshot["lang"],
            }
            recent = data.setdefault("recentChecks", [])
            recent.insert(0, event)
            data["recentChecks"] = recent[:500]
            _save_stats(data)

        self._send_json(200, {"ok": True})

    def _handle_get_stats(self, query_str: str):
        qs = urllib.parse.parse_qs(query_str)
        if ADMIN_TOKEN:
            auth = self.headers.get("Authorization", "")
            bearer = auth[7:].strip() if auth.startswith("Bearer ") else ""
            token = bearer or (qs.get("token", [""])[0].strip())
            if not token or not hmac.compare_digest(token, ADMIN_TOKEN):
                self._send_json(401, {"error": "Unauthorized"})
                return

        today = datetime.now(timezone.utc).isoformat()[:10]
        with STATS_LOCK:
            data = _load_stats()

        wallets = list(data.get("wallets", {}).values())
        sort_by = (qs.get("sort", ["recent"])[0] or "recent").lower()
        if sort_by == "checks":
            wallets.sort(key=lambda w: w.get("checksCount", 0), reverse=True)
        elif sort_by == "volume":
            wallets.sort(key=lambda w: w.get("eligibleVolumeUsd", 0), reverse=True)
        else:
            wallets.sort(key=lambda w: w.get("lastCheckedAt") or "", reverse=True)

        payload = {
            "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "summary": {
                "totalChecks": int(data.get("totalChecks", 0)),
                "uniqueWallets": len(wallets),
                "checksTodayUtc": int(data.get("daily", {}).get(today, 0)),
            },
            "wallets": wallets,
            "recentChecks": data.get("recentChecks", [])[:100],
        }

        extra = {}
        if qs.get("download", [""])[0] in ("1", "true"):
            extra["Content-Disposition"] = f'attachment; filename="jumper-raffle-stats-{today}.json"'
        self._send_json(200, payload, extra_headers=extra)

    def _proxy_jumper_pass(self, wallet: str):
        upstream = f"https://api.jumper.xyz/v1/wallets/{wallet}/rewards"
        req = urllib.request.Request(
            upstream,
            headers={
                "Accept": "application/json",
                "User-Agent": "JumperRaffleCalculator/1.0",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                body = resp.read()
                status = resp.status
        except urllib.error.HTTPError as exc:
            body = exc.read() or json.dumps({"error": str(exc)}).encode("utf-8")
            status = exc.code
        except Exception as exc:
            body = json.dumps({"error": f"Upstream error: {exc}"}).encode("utf-8")
            status = 502

        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), RaffleHandler)
    print(f"Serving Jumper Raffle Calculator at http://localhost:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
