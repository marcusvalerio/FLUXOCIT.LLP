#!/usr/bin/env bash
# Publica o ARGUS.LLP na Cloudflare (site + API num Worker). Precisa de CLOUDFLARE_API_TOKEN.
set -euo pipefail
cd "$(dirname "$0")/.."
VITE_API_BASE_URL=/ npm run build
python3 cloudflare/gen.py
trap 'find dist -name "*.bin" -delete' EXIT
(cd cloudflare && ../worker/node_modules/.bin/wrangler deploy)
