#!/bin/bash
set -e
set -a

ENV_FILES=(
  /opt/envs/mystor.env
)

for f in "${ENV_FILES[@]}"; do
  [ -f "$f" ] || { echo "❌ Missing $f"; exit 1; }
  source "$f"
done

set +a

# Validate required secrets are present — no silent fallbacks allowed
REQUIRED_VARS=(
  DB_HOST
  DB_NAME
  MSPK_AUTH_API_KEY
  MSPK_AUTH_API_SECRET
)

for var in "${REQUIRED_VARS[@]}"; do
  if [ -z "${!var}" ]; then
    echo "❌ Required environment variable '$var' is not set in /opt/envs/mystor.env"
    exit 1
  fi
done

echo "✅ All required environment variables are present"
