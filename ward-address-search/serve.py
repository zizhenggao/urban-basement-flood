#!/usr/bin/env python3
"""Serve the address search page and look up addresses for it.

Open http://127.0.0.1:8765/ after starting this file. The page cannot call the
public geocoder on its own, so this server does that lookup and returns the
matching places.
"""

import json
import subprocess
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8765


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/geocode":
            query = urllib.parse.parse_qs(parsed.query).get("q", [""])[0].strip()
            self._geocode(query)
            return
        if parsed.path == "/":
            self.path = "/address-search.html"
        super().do_GET()

    def _geocode(self, query):
        if not query:
            self._send_json(400, {"error": "Type an address."})
            return
        url = "https://photon.komoot.io/api/?" + urllib.parse.urlencode(
            {
                "q": f"{query}, Toronto",
                "lat": "43.72",
                "lon": "-79.38",
                "limit": "5",
            }
        )
        try:
            raw = subprocess.check_output(
                [
                    "curl",
                    "-fsS",
                    "--max-time",
                    "20",
                    "-A",
                    "urban-basement-flood ward search",
                    url,
                ],
                timeout=25,
            )
            data = json.loads(raw)
        except Exception as exc:
            self._send_json(502, {"error": f"Address search failed: {exc}"})
            return
        self._send_json(200, data)

    def _send_json(self, code, payload):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Address search is at http://{HOST}:{PORT}/")
    server.serve_forever()
