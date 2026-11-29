#!/bin/bash
set -e

echo "Pulling latest image..."
docker compose build --no-cache

echo "Recreating containers..."
docker compose up -d

echo "Deploy complete"