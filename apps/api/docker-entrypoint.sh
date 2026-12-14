#!/bin/sh
set -eu

case "${1:-api}" in
  api)
    exec uvicorn --factory cellscribe.main:create_app --app-dir /app/src --host 0.0.0.0 --port 8000 \
      --no-server-header --no-proxy-headers
    ;;
  worker)
    exec python -m cellscribe.worker
    ;;
  scheduler)
    exec python -m cellscribe.scheduler
    ;;
  bootstrap)
    exec python -m cellscribe.core.db.bootstrap
    ;;
  migrate)
    cd /app
    exec alembic upgrade head
    ;;
  prepare)
    python -m cellscribe.core.db.bootstrap
    cd /app
    exec alembic upgrade head
    ;;
  *)
    exec "$@"
    ;;
esac
# Starts the API, the worker, the scheduler, the database bootstrap or the migrations, by the first argument.
