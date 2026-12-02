#!/bin/sh
# Пишет адрес бэкенда в config.js при старте контейнера.
set -eu
url=$(printf '%s' "${TWIN_API_URL:-http://localhost:8090}" | sed 's/["\\]//g')
printf 'window.TWIN_CONFIG = { apiUrl: "%s" };\n' "$url" > /usr/share/nginx/html/config.js
echo "digital-twin-ui: бэкенд $url"
