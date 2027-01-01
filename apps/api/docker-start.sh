#!/bin/sh
set -eu

# Existing Prisma 7 databases already have tables but no Prisma 8 signature.
# Empty databases skip signing; db migrate creates the schema from the baseline.
if npx prisma db verify >/tmp/prisma-verify.log 2>&1; then
  echo "Database matches Prisma contract"
else
  if npx prisma db sign >/tmp/prisma-sign.log 2>&1; then
    echo "Signed existing database for Prisma 8"
  else
    echo "Database is empty or unsigned; applying migrations"
  fi
fi

npx prisma db migrate
npx tsx prisma/seed.ts
exec node dist/index.js
