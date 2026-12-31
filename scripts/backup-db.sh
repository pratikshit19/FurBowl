#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
POSTGRES_USER="${POSTGRES_USER:-praso}"
POSTGRES_DB="${POSTGRES_DB:-praso}"
EXTRA_BACKUP_DBS="${EXTRA_BACKUP_DBS:-}"
TIMESTAMP="$(date +%Y-%m-%d_%H-%M-%S)"

mkdir -p "$BACKUP_DIR"

dump_db() {
  local db="$1"
  local out_file="${BACKUP_DIR}/${db}_${TIMESTAMP}.sql.gz"
  echo "Creating PostgreSQL backup for '${db}' at ${out_file}..."
  docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" "$db" | gzip > "$out_file"
  find "$BACKUP_DIR" -type f -name "${db}_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete
}

dump_db "$POSTGRES_DB"

if [ -n "$EXTRA_BACKUP_DBS" ]; then
  IFS=',' read -ra EXTRA_LIST <<< "$EXTRA_BACKUP_DBS"
  for extra_db in "${EXTRA_LIST[@]}"; do
    trimmed="$(echo "$extra_db" | xargs)"
    [ -n "$trimmed" ] && dump_db "$trimmed"
  done
fi

echo "Backup complete."
