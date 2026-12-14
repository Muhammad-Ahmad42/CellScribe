#!/bin/sh
set -u

HOUR="${BACKUP_HOUR_UTC:-02}"

while true; do
  NOW="$(date -u +%s)"
  TODAY="$(date -u +%Y-%m-%d)"
  NEXT="$(date -u -d "$TODAY $HOUR:00:00" +%s 2> /dev/null || echo 0)"
  [ "$NEXT" -gt "$NOW" ] || NEXT=$((NEXT + 86400))
  [ "$NEXT" -gt "$NOW" ] || NEXT=$((NOW + 86400))
  sleep $((NEXT - NOW))
  /backup/backup.sh || echo "backup failed" >&2
done

# Runs backup.sh once a day at BACKUP_HOUR_UTC (default 02) inside the backup container.
