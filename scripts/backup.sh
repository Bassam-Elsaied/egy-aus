#!/bin/sh
set -eu
COMPOSE_FILE=${COMPOSE_FILE:-compose.yaml}
ENV_FILE=${ENV_FILE:-.env}
STAMP=$(date +%Y%m%d-%H%M%S)
OUT=${1:-"./backups/$STAMP"}
mkdir -p "$OUT"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" --clean --if-exists --no-owner --no-acl "$POSTGRES_DB"' > "$OUT/postgres.sql"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T api sh -c 'cd /data/media && tar -cf - .' > "$OUT/media.tar"
echo "Backup written to $OUT"
