#!/usr/bin/env bash
# sync-learnings.sh — Fetch learnings from Agentic Manager API and append to SKILL.md.
#
# Usage:
#   AM_API_BASE=https://api.agenticmanager.io/api \
#   AM_AUTH_TOKEN=<jwt> \
#   AM_PROJECT_ID=<uuid> \
#   ./sync-learnings.sh
#
# Optional env:
#   LEARNING_TAG=skill-improvement
#   TARGET_FILE=/path/to/SKILL.md
#
# Requires: curl, jq

set -euo pipefail

API_BASE="${AM_API_BASE:-${API_BASE:-${API_URL:-${1:-https://api.agenticmanager.io/api}}}}"
AUTH_TOKEN="${AM_AUTH_TOKEN:-${AUTH_TOKEN:-${2:-}}}"
AUTH_HEADER_INPUT="${AM_AUTH_HEADER:-${AUTH_HEADER:-}}"
PROJECT_ID="${AM_PROJECT_ID:-${PROJECT_ID:-${3:-}}}"
LEARNING_TAG="${LEARNING_TAG:-skill-improvement}"

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TARGET_FILE="${TARGET_FILE:-$SKILL_DIR/SKILL.md}"
SYNC_MARKER="<!-- LEARNINGS SYNC -->"

if [[ -z "$AUTH_TOKEN" && -n "$AUTH_HEADER_INPUT" ]]; then
  AUTH_TOKEN="${AUTH_HEADER_INPUT#Authorization: Bearer }"
fi

if [[ -z "$AUTH_TOKEN" ]]; then
  echo "Error: AM_AUTH_TOKEN/AUTH_TOKEN (or AM_AUTH_HEADER/AUTH_HEADER) is required" >&2
  exit 1
fi

if [[ -z "$PROJECT_ID" ]]; then
  echo "Error: AM_PROJECT_ID/PROJECT_ID is required" >&2
  exit 1
fi

if [[ ! -f "$TARGET_FILE" ]]; then
  echo "Error: target markdown file not found at $TARGET_FILE" >&2
  exit 1
fi

echo "Fetching learnings tagged '$LEARNING_TAG'..."

RESPONSE=$(curl -fsS "${API_BASE}/learnings?project_id=${PROJECT_ID}&tag=${LEARNING_TAG}" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -H "Accept: application/json")

LEARNINGS=$(printf '%s' "$RESPONSE" | jq -r '.data[]?.content // empty')

if [[ -z "$LEARNINGS" ]]; then
  echo "No learnings found with tag '$LEARNING_TAG'."
  exit 0
fi

COUNT=$(printf '%s\n' "$LEARNINGS" | wc -l | tr -d ' ')
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

echo "Found $COUNT learnings to sync."

TMP_FILE=$(mktemp)
trap 'rm -f "$TMP_FILE"' EXIT

if grep -q "$SYNC_MARKER" "$TARGET_FILE"; then
  awk -v marker="$SYNC_MARKER" 'index($0, marker) {exit} {print}' "$TARGET_FILE" > "$TMP_FILE"
else
  cat "$TARGET_FILE" > "$TMP_FILE"
fi

{
  echo
  echo "$SYNC_MARKER"
  echo "## Synced Learnings ($TIMESTAMP)"
  echo
  while IFS= read -r learning; do
    [[ -z "$learning" ]] && continue
    echo "- $learning"
  done <<< "$LEARNINGS"
} >> "$TMP_FILE"

mv "$TMP_FILE" "$TARGET_FILE"
trap - EXIT

echo "Updated $TARGET_FILE with $COUNT learnings (synced at $TIMESTAMP)."
