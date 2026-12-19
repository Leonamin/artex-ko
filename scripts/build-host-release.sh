#!/usr/bin/env bash
# Build the self-contained Artex binary (embedded Next.js frontend) and stage
# the files the host-release systemd unit needs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

NODE_BIN="${NODE_BIN:-/home/leonamin/.nvm/versions/node/v24.17.0/bin}"
if [[ -d "$NODE_BIN" ]]; then
  export PATH="$NODE_BIN:$PATH"
fi

echo "==> build web frontend"
(
  cd web
  npm ci --include=dev --no-audit --no-fund
  npm run build:static
)

echo "==> embed frontend into Go server"
rm -rf server/webui/dist
mkdir -p server/webui/dist
cp -a web/out/. server/webui/dist/

echo "==> build artex binary"
CGO_ENABLED=0 go build -tags embedui -o artex ./cmd/artex

echo "==> stage host-release"
rm -rf dist/host-release
mkdir -p dist/host-release/scripts
install -m 0755 artex dist/host-release/artex
cp -a skills dist/host-release/skills
install -m 0755 scripts/opencode-go-proxy.py dist/host-release/scripts/opencode-go-proxy.py
echo "==> staged: $ROOT/dist/host-release"
