"""Self-check for dashboard/plugin_api.py. Run with a Python that has fastapi (Hermes' venv)."""
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "dashboard"))
import plugin_api  # noqa: E402

REPLY = {"code": 200, "body": b'{"limits": {"five_hour": {"used": 15.0}}}'}
SEEN = []


class Fake(BaseHTTPRequestHandler):
    def do_GET(self):
        SEEN.append(self.path)
        if self.path == "/api/summary":
            code, body = REPLY["code"], REPLY["body"]
        elif self.path == "/style.css":
            code, body = 200, b":root{--bg:#fff}"
        elif "embed=1" in self.path:
            code, body = 200, json.dumps({"title": "History", "body": "<section></section>"}).encode()
        else:
            code, body = 404, b""
        self.send_response(code)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


srv = HTTPServer(("127.0.0.1", 0), Fake)
threading.Thread(target=srv.serve_forever, daemon=True).start()
os.environ["USAGECAST_URL"] = f"http://127.0.0.1:{srv.server_port}/"
os.environ.pop("USAGECAST_PUBLIC_URL", None)

st, body = plugin_api.fetch_summary()
assert st == 200 and body["limits"]["five_hour"]["used"] == 15.0 and "dashboard_url" not in body, (st, body)

os.environ["USAGECAST_PUBLIC_URL"] = "https://usage.example.org"
assert plugin_api.fetch_summary()[1]["dashboard_url"] == "https://usage.example.org"
os.environ["USAGECAST_PUBLIC_URL"] = "javascript:alert(1)"
assert "dashboard_url" not in plugin_api.fetch_summary()[1]

# Pages: only the read-only ones, always as embed, the language from the app, the dashboard's own query kept
st, body = plugin_api.fetch_page("/history?p=7&embed=0&lang=en", "de")
assert st == 200 and body["title"] == "History", (st, body)
assert SEEN[-1] == "/history?p=7&embed=1&lang=de", SEEN[-1]
assert plugin_api.fetch_page("/s/abc%20def?p=w")[0] == 200 and SEEN[-1] == "/s/abc%20def?p=w&embed=1", SEEN[-1]
assert plugin_api.fetch_page("/")[0] == 200 and plugin_api.fetch_page("")[0] == 200
plugin_api.fetch_page("/sessions", "x/y")
assert "lang" not in SEEN[-1], SEEN[-1]
for bad in ("/settings", "/settings/notify", "/api/summary", "/job/x.img", "http://evil.example/", "//evil.example/history",
            "/s/a/b", "/history/../settings", "/%2e%2e/settings"):
    n = len(SEEN)
    assert plugin_api.fetch_page(bad)[0] == 400 and len(SEEN) == n, bad
assert plugin_api.fetch_style() == (200, {"css": ":root{--bg:#fff}"})

REPLY.update(code=500, body=b"oops")
st, body = plugin_api.fetch_summary()
assert st == 502 and "500" in body["error"], (st, body)

REPLY.update(code=200, body=b"[1, 2]")
assert plugin_api.fetch_summary()[0] == 502
REPLY.update(code=200, body=b"not json")
assert plugin_api.fetch_summary()[0] == 502

srv.shutdown()
srv.server_close()
os.environ["USAGECAST_URL"] = f"http://127.0.0.1:{srv.server_port}"
st, body = plugin_api.fetch_summary()
assert st == 502 and "not reachable" in body["error"], (st, body)
assert plugin_api.fetch_page("/history")[0] == 502 and plugin_api.fetch_style()[0] == 502

resp = plugin_api.summary()
assert resp.status_code == 502 and json.loads(resp.body)["error"]
assert plugin_api.page(u="/settings").status_code == 400
print("ok")
