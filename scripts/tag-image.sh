#!/bin/bash
echo "🏷 Tagging images as stable"

services=(
  "mspkapps/cloudstorage-backend"
  "mspkapps/cloudstorage-frontend"
)

for svc in "${services[@]}"; do
  docker tag ${svc}:${IMAGE_TAG} ${svc}:stable
done
