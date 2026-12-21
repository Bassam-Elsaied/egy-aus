#!/bin/sh
set -eu
mkdir -p "${MEDIA_ROOT:-/data/media}"
if [ "$(id -u)" = "0" ]; then
  chown -R egyaus:egyaus "${MEDIA_ROOT:-/data/media}"
  if [ "$#" -gt 0 ]; then
    exec runuser -u egyaus -- "$@"
  fi
  exec runuser -u egyaus -- node dist/main.js
fi
if [ "$#" -gt 0 ]; then
  exec "$@"
fi
exec node dist/main.js
