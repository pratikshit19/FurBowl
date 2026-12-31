#!/usr/bin/env bash
set -euo pipefail

# Provision an isolated database + role on the shared praso-postgres container
# Usage: ./scripts/provision-db.sh <db_name> <db_user> <db_password>
# Example: ./scripts/provision-db.sh sriraaj sriraaj_user "StrongRandomPass123"

if [ "$#" -ne 3 ]; then
  echo "Usage: $0 <db_name> <db_user> <db_password>"
  exit 1
fi

DB_NAME="$1"
DB_USER="$2"
DB_PASS="$3"
ADMIN_USER="${POSTGRES_USER:-praso}"
ADMIN_DB="${POSTGRES_DB:-praso}"

if [[ ! "$DB_NAME" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]] || [[ ! "$DB_USER" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]]; then
  echo "Error: db_name and db_user must contain only letters, digits, and underscores."
  exit 1
fi

echo "Provisioning isolated PostgreSQL role '${DB_USER}' and database '${DB_NAME}'..."
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U "$ADMIN_USER" -d "$ADMIN_DB" \
  -v db_user="$DB_USER" -v db_pass="$DB_PASS" -v db_name="$DB_NAME" <<'EOSQL'
SELECT format('CREATE USER %I WITH PASSWORD %L', :'db_user', :'db_pass')
WHERE NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = :'db_user')\gexec

SELECT format('CREATE DATABASE %I OWNER %I', :'db_name', :'db_user')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'db_name')\gexec

SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', :'db_name')\gexec
SELECT format('GRANT ALL PRIVILEGES ON DATABASE %I TO %I', :'db_name', :'db_user')\gexec
EOSQL

echo "Done! Connection string from containers on 'praso_net':"
echo "DATABASE_URL=postgresql://${DB_USER}:${DB_PASS}@postgres:5432/${DB_NAME}"
