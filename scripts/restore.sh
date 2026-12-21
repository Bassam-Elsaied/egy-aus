#!/bin/sh
set -eu
COMPOSE_FILE=${COMPOSE_FILE:-compose.yaml}
ENV_FILE=${ENV_FILE:-.env}
SRC=${1:?Usage: restore.sh <backup-dir>}
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"'
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' < "$SRC/postgres.sql"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T api sh -c 'rm -rf /data/media/* && mkdir -p /data/media && cd /data/media && tar -xf -' < "$SRC/media.tar"
echo "Restore completed from $SRC"
