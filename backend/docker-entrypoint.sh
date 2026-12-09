#!/bin/sh
set -e

echo "Syncing Prisma schema with PostgreSQL..."
npx prisma db push --skip-generate

if [ "$RUN_DB_SEED" = "true" ]; then
  echo "Running Prisma database seed..."
  node prisma/seed.js
fi

echo "Starting Praso API Server..."
exec node src/server.js
