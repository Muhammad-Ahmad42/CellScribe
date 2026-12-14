#!/bin/sh
set -eu

: "${BACKUP_DIR:?set BACKUP_DIR}"
: "${PGHOST:?set PGHOST}"
: "${PGUSER:?set PGUSER}"
: "${PGPASSWORD:?set PGPASSWORD}"
DATABASE="${BACKUP_DATABASE:-cellscribe}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-14}"
KEEP_MIN="${BACKUP_KEEP_MIN:-3}"

mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET="$BACKUP_DIR/$DATABASE-$STAMP.dump"

pg_dump --format=custom --no-owner --dbname="$DATABASE" --file="$TARGET.partial"
pg_restore --list "$TARGET.partial" > /dev/null
mv "$TARGET.partial" "$TARGET"
echo "backup written: $TARGET"

COUNT="$(find "$BACKUP_DIR" -name "$DATABASE-*.dump" | wc -l)"
find "$BACKUP_DIR" -name "$DATABASE-*.dump" -mtime +"$KEEP_DAYS" | sort | while read -r OLD; do
  if [ "$COUNT" -gt "$KEEP_MIN" ]; then
    rm -f "$OLD"
    COUNT=$((COUNT - 1))
    echo "removed old backup: $OLD"
  fi
done

# Nightly pg_dump in custom format, checked readable, then pruned by age while keeping a minimum count.
