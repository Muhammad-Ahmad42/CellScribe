# Backups

A nightly `pg_dump` of the `cellscribe` database, kept by age, plus a check that proves a backup restores.

## What runs

- `backup.sh`: dumps in custom format to `BACKUP_DIR`, checks the file is readable with `pg_restore --list`, writes it under its final name only then, and removes dumps older than `BACKUP_KEEP_DAYS` (default 14) while always keeping the newest `BACKUP_KEEP_MIN` (default 3).
- `nightly.sh`: runs `backup.sh` every day at `BACKUP_HOUR_UTC` (default 02).
- `compose.yaml`: the service `backup` under the profile `backup`, built from the same pinned `postgres` image, on the main stack's network.
- `restore-check.sh`: restores the newest dump (or the file you name) into a throwaway database, counts tables and rows, drops the database.

## Start the nightly backup

The main stack must be running (`docker compose -f infra/compose.yaml up -d --wait`). From the repository root:

```
docker compose -f infra/compose.yaml -f infra/backup/compose.yaml --profile backup up -d backup
```

Variables, set in `infra/.env` (names only here; see `infra/env.example`): `CELLSCRIBE_BACKUP_DIR` (host folder for the dumps, default `infra/backup/data`), `CELLSCRIBE_BACKUP_KEEP_DAYS`, `CELLSCRIBE_BACKUP_KEEP_MIN`, `CELLSCRIBE_BACKUP_HOUR_UTC`.

The dump runs as the compose superuser, which is the only login that reads every table through forced row-level security. Keep the dump folder on a different disk from the database volume, and copy it off the host: a backup on the same disk does not survive the disk.

## One backup now

```
docker compose -f infra/compose.yaml -f infra/backup/compose.yaml --profile backup run --rm --entrypoint /backup/backup.sh backup
```

## Restore check (run it weekly, and after any change to the backup)

```
docker compose -f infra/compose.yaml -f infra/backup/compose.yaml --profile backup run --rm --entrypoint /backup/restore-check.sh backup
```

It prints `restored <file> into <scratch>: N tables, M rows` and `restore check passed`, and exits non-zero if the restore fails or no table comes back. Compare the row count with the live database when you need more than "it restores".

## Restore for real

1. Stop the API, the worker and the scheduler, so nothing writes.
2. Create an empty database and restore into it, as the superuser:
   ```
   createdb cellscribe_restored
   pg_restore --no-owner --dbname=cellscribe_restored /backups/cellscribe-<stamp>.dump
   ```
3. Run the bootstrap (`python -m cellscribe.core.db.bootstrap`) against it so the roles, grants and the `vector` extension exist, then `alembic upgrade head` to bring the schema to the current revision.
4. Point the services at the restored database (rename it to `cellscribe` after dropping or renaming the damaged one), start them, and check `GET /healthz` and one sign-in.
5. Uploaded files are not in the database. Restore the storage folder from its own copy.

Files in `data/` hold customer data: never commit them.
