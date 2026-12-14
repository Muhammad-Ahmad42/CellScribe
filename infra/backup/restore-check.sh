#!/bin/sh
set -eu

: "${PGHOST:?set PGHOST}"
: "${PGUSER:?set PGUSER}"
: "${PGPASSWORD:?set PGPASSWORD}"
: "${BACKUP_DIR:?set BACKUP_DIR}"
SOURCE_DATABASE="${BACKUP_DATABASE:-cellscribe}"
DUMP="${1:-$(find "$BACKUP_DIR" -name "$SOURCE_DATABASE-*.dump" | sort | tail -n 1)}"
SCRATCH="restore_check_$(date -u +%s)"

[ -n "$DUMP" ] && [ -f "$DUMP" ] || { echo "no backup file found" >&2; exit 2; }

cleanup() { dropdb --if-exists "$SCRATCH" > /dev/null 2>&1 || true; }
trap cleanup EXIT

createdb "$SCRATCH"
psql --dbname="$SCRATCH" --quiet --command="CREATE EXTENSION IF NOT EXISTS vector" > /dev/null 2>&1 || true
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$SCRATCH" "$DUMP" || {
  echo "restore failed: $DUMP" >&2
  exit 1
}

TABLES="$(psql --dbname="$SCRATCH" --tuples-only --no-align --command="SELECT count(*) FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog','information_schema')")"
ROWS="$(psql --dbname="$SCRATCH" --tuples-only --no-align --command="SELECT coalesce(sum((xpath('/row/c/text()', query_to_xml(format('SELECT count(*) AS c FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::bigint), 0) FROM information_schema.tables WHERE table_type = 'BASE TABLE' AND table_schema NOT IN ('pg_catalog','information_schema')")"

echo "restored $DUMP into $SCRATCH: $TABLES tables, $ROWS rows"
[ "$TABLES" -gt 0 ] || { echo "restore check failed: no tables" >&2; exit 1; }
echo "restore check passed"

# Restores a backup into a throwaway database as the login given, counts tables and rows, then drops it.
