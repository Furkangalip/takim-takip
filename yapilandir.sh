#!/usr/bin/env bash
# URL ve KEY değişkenlerinden site/config.js üretir. Anahtar tarayıcıya gider, bu yüzden gizli anahtarı reddeder.
set -euo pipefail
cd "$(dirname "$0")"
[[ "${URL:-}" =~ ^https://[a-z0-9-]+\.supabase\.co/?$ ]] || { echo "::error::SUPABASE_URL eksik veya hatalı (https://xxxx.supabase.co)"; exit 1; }
rol=""
if [[ "${KEY:-}" == eyJ*.*.* ]]; then
  g=$(cut -d. -f2 <<<"$KEY" | tr '_-' '/+'); while (( ${#g} % 4 )); do g+="="; done
  rol=$(base64 -d <<<"$g" | jq -r .role)
fi
[[ "${KEY:-}" == sb_publishable_* || "$rol" == anon ]] || { echo "::error::SUPABASE_KEY publishable (veya anon) anahtar olmalı. Gizli anahtarı buraya koymayın."; exit 1; }
jq -nr --arg url "${URL%/}" --arg key "$KEY" '"window.TAKIM = \({url: $url, key: $key} | tojson);"' > site/config.js
