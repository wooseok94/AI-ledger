#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL backup script with 14-day retention
# Optional crontab entry on EC2 (every day at 04:00 KST):
#   0 4 * * * /home/ubuntu/AI-ledger/deploy/backup-db.sh >> /home/ubuntu/backups/backup.log 2>&1

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [ -f "$REPO_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$REPO_DIR/.env"
  set +a
fi

DB_NAME="${POSTGRES_DB:-ailedger}"
DB_USER="${POSTGRES_USER:-ailedger}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
TARGET_FILE="$BACKUP_DIR/ailedger_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"
docker exec ai-ledger-postgres pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$TARGET_FILE"
find "$BACKUP_DIR" -name 'ailedger_*.sql.gz' -type f -mtime +"$RETENTION_DAYS" -delete

echo "[$(date -Iseconds)] Backup saved: $TARGET_FILE ($(du -h "$TARGET_FILE" | cut -f1))"
