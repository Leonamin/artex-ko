#!/usr/bin/env python3
"""OpenAI-compatible localhost adapter for OpenCode Go.

Artex stores a static API key in its LLM profile. OpenCode Go's signed-in
account credential lives in OpenCode's local database and is refreshed by
OpenCode itself, so this small proxy reads the current access token per request
and forwards the OpenAI-compatible request to OpenCode Go. The real token never
needs to be copied into Artex's config/database.

Endpoint: http://127.0.0.1:8791/openai/v1/... -> https://opencode.ai/inference/go/openai/v1/...
"""

from __future__ import annotations

import http.client
import json
import os
import sqlite3
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LISTEN_HOST = os.environ.get("ARTEX_OPENCODE_GO_HOST", "127.0.0.1")
LISTEN_PORT = int(os.environ.get("ARTEX_OPENCODE_GO_PORT", "8791"))
UPSTREAM_HOST = "opencode.ai"
UPSTREAM_PREFIX = "/inference/go"
OPENCODE_DB = os.environ.get(
    "ARTEX_OPENCODE_DB",
    os.path.join(os.path.expanduser("~"), ".local", "share", "opencode", "opencode.db"),
)
UPSTREAM_TIMEOUT = 600

_print_lock = threading.Lock()


def log(msg: str) -> None:
    with _print_lock:
        print(f"[opencode-go-proxy] {msg}", file=sys.stderr, flush=True)


def load_access_token() -> str:
    uri = f"file:{OPENCODE_DB}?mode=ro"
    con = sqlite3.connect(uri, uri=True, timeout=5)
    try:
        row = con.execute(
            "SELECT value FROM credential WHERE integration_id='opencode' "
            "ORDER BY time_updated DESC LIMIT 1"
        ).fetchone()
    finally:
        con.close()
    if not row:
        raise RuntimeError("OpenCode account credential not found in local database")
    try:
        cred = json.loads(row[0])
    except Exception as exc:
        raise RuntimeError(f"invalid OpenCode credential JSON: {exc}") from exc
    token = cred.get("access")
    if not token:
        raise RuntimeError("OpenCode account credential has no access token")
    return str(token)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args) -> None:  # noqa: A003 - stdlib signature
        log(fmt % args)

    def _read_body(self) -> bytes | None:
        te = (self.headers.get("Transfer-Encoding") or "").lower()
        if "chunked" in te:
            chunks: list[bytes] = []
            while True:
                line = self.rfile.readline().strip()
                if not line:
                    continue
                size = int(line.split(b";", 1)[0], 16)
                if size == 0:
                    self.rfile.readline()
                    break
                chunks.append(self.rfile.read(size))
                self.rfile.read(2)  # trailing CRLF
            return b"".join(chunks)
        raw_len = self.headers.get("Content-Length")
        if not raw_len:
            return None
        try:
            n = int(raw_len)
        except ValueError:
            return None
        if n <= 0:
            return b""
        return self.rfile.read(n)

    def _proxy(self) -> None:
        try:
            token = load_access_token()
        except Exception as exc:
            body = json.dumps({"error": {"type": "proxy_error", "message": str(exc)}}).encode()
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(body)
            self.close_connection = True
            return

        body = self._read_body() if self.command not in ("GET", "HEAD", "OPTIONS") else None
        path = self.path
        if not path.startswith("/"):
            path = "/" + path
        target = UPSTREAM_PREFIX + path

        headers: dict[str, str] = {}
        for key, value in self.headers.items():
            lk = key.lower()
            if lk in (
                "host",
                "authorization",
                "content-length",
                "connection",
                "transfer-encoding",
                "accept-encoding",
                "keep-alive",
                "proxy-connection",
                "proxy-authorization",
                "te",
                "trailer",
                "upgrade",
            ):
                continue
            headers[key] = value
        headers["Authorization"] = f"Bearer {token}"
        headers["User-Agent"] = "artex-ko/1.0"
        headers["Connection"] = "close"
        if not headers.get("x-opencode-session") and not headers.get("X-OpenCode-Session"):
            headers["x-opencode-session"] = "artex-local"
        if body is not None:
            headers["Content-Length"] = str(len(body))

        conn = http.client.HTTPSConnection(UPSTREAM_HOST, timeout=UPSTREAM_TIMEOUT)
        try:
            conn.request(self.command, target, body=body, headers=headers)
            resp = conn.getresponse()
        except Exception as exc:
            try:
                conn.close()
            except Exception:
                pass
            msg = json.dumps({"error": {"type": "proxy_error", "message": str(exc)}}).encode()
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(msg)))
            self.send_header("Connection", "close")
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(msg)
            self.close_connection = True
            return

        self.send_response(resp.status, resp.reason)
        ctype = resp.getheader("Content-Type")
        if ctype:
            self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True

        if self.command == "HEAD":
            try:
                resp.read()
            finally:
                conn.close()
            return

        try:
            while True:
                chunk = resp.read1(65536)
                if not chunk:
                    break
                self.wfile.write(chunk)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as exc:
            log(f"stream error after status {resp.status}: {exc}")
        finally:
            try:
                conn.close()
            except Exception:
                pass

    do_GET = _proxy
    do_POST = _proxy
    do_PUT = _proxy
    do_PATCH = _proxy
    do_DELETE = _proxy
    do_HEAD = _proxy
    do_OPTIONS = _proxy


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main() -> int:
    srv = Server((LISTEN_HOST, LISTEN_PORT), Handler)
    log(f"listening on http://{LISTEN_HOST}:{LISTEN_PORT} -> https://{UPSTREAM_HOST}{UPSTREAM_PREFIX}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
