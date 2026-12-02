import getpass
import json
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}
    def do_GET(self):
        if self.path == "/session.json":
            user = getpass.getuser()
            domain = os.getenv("USERDOMAIN")
            account = f"{domain}\\{user}" if domain else user
            payload = json.dumps({"account": account}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8426
with ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=ROOT)) as server:
    print(f"http://127.0.0.1:{port}/", flush=True)
    server.serve_forever()
