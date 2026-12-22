"""Self-check for dashboard/plugin_api.py. Run with a Python that has fastapi (Hermes' venv)."""
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "dashboard"))
import plugin_api  # noqa: E402

REPLY = {"code": 200, "body": b'{"limits": {"five_hour": {"used": 15.0}}}'}


class Fake(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(REPLY["code"] if self.path == "/api/summary" else 404)
        self.end_headers()
        self.wfile.write(REPLY["body"])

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

REPLY.update(code=500, body=b"oops")
st, body = plugin_api.fetch_summary()
assert st == 502 and "500" in body["error"], (st, body)

REPLY.update(code=200, body=b"[1, 2]")
assert plugin_api.fetch_summary()[0] == 502
REPLY.update(code=200, body=b"not json")
assert plugin_api.fetch_summary()[0] == 502

srv.shutdown()
os.environ["USAGECAST_URL"] = f"http://127.0.0.1:{srv.server_port}"
st, body = plugin_api.fetch_summary()
assert st == 502 and "not reachable" in body["error"], (st, body)

resp = plugin_api.summary()
assert resp.status_code == 502 and json.loads(resp.body)["error"]
print("ok")
