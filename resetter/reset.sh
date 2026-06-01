#!/bin/bash

# Configuration and defaults
if [ -n "$RESET_INTERVAL_SECONDS" ]; then
  RESET_INTERVAL_HOURS=""
else
  RESET_INTERVAL_HOURS=${RESET_INTERVAL_HOURS:-4}
  RESET_INTERVAL_SECONDS=$((RESET_INTERVAL_HOURS * 3600))
fi

CHALLENGE_IMAGE=${CHALLENGE_IMAGE:-"ctf_challenge"}
CHALLENGE_NAME=${CHALLENGE_NAME:-"ctf_challenge"}
CHALLENGE_PORT=${CHALLENGE_PORT:-"8080"}
CHALLENGE_NETWORK=${CHALLENGE_NETWORK:-"ctf_challenge_network"}

BACKEND_URL=${BACKEND_URL:-"http://backend:8000"}
INTERNAL_SECRET=${INTERNAL_SECRET:-"change_this_secret"}

echo "[$(date)] Resetter sidecar initialized."
if [ -n "$RESET_INTERVAL_HOURS" ]; then
  echo "[$(date)] Target reset interval: $RESET_INTERVAL_HOURS hours ($RESET_INTERVAL_SECONDS seconds)."
else
  echo "[$(date)] Target reset interval: $RESET_INTERVAL_SECONDS seconds (override)."
fi
echo "[$(date)] Sibling challenge container: $CHALLENGE_NAME ($CHALLENGE_IMAGE)"
echo "[$(date)] Sibling challenge network: $CHALLENGE_NETWORK, port: $CHALLENGE_PORT"

while true; do
  echo "[$(date)] Starting reset cycle..."
  
  # Ensure the target challenge docker network exists on the host
  echo "[$(date)] Ensuring network '$CHALLENGE_NETWORK' exists..."
  docker network create "$CHALLENGE_NETWORK" 2>/dev/null || true

  # Stop and remove the old container
  echo "[$(date)] Stopping challenge container '$CHALLENGE_NAME'..."
  docker stop "$CHALLENGE_NAME" 2>/dev/null || true
  docker rm "$CHALLENGE_NAME" 2>/dev/null || true

  # Start the new container
  echo "[$(date)] Running fresh challenge container '$CHALLENGE_NAME' on network '$CHALLENGE_NETWORK'..."
  docker run -d \
    --name "$CHALLENGE_NAME" \
    --network "$CHALLENGE_NETWORK" \
    -p "$CHALLENGE_PORT:80" \
    "$CHALLENGE_IMAGE"

  # Trigger portal countdown timer reset via shared internal secret
  echo "[$(date)] Triggering portal countdown timer reset at '$BACKEND_URL'..."
  RESET_RESPONSE=$(curl -s -X POST "$BACKEND_URL/api/internal/reset-timer" \
    -H "X-Internal-Secret: $INTERNAL_SECRET")
  
  echo "[$(date)] Backend internal reset response: $RESET_RESPONSE"

  echo "[$(date)] Reset cycle completed successfully. Sleeping for $RESET_INTERVAL_SECONDS seconds..."
  sleep "$RESET_INTERVAL_SECONDS"
done
