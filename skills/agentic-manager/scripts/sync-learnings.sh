#!/usr/bin/env bash
# sync-learnings.sh — Fetch learnings from Agentic Manager API and append to SKILL.md
#
# Usage:
#   ./sync-learnings.sh
#   API_URL=http://localhost:1234 AUTH_TOKEN=<jwt> PROJECT_ID=<uuid> ./sync-learnings.sh
#
# Requires: curl, jq

set -euo pipefail

API_URL="${API_URL:-${1:-http://localhost:1234}}"
AUTH_TOKEN="${AUTH_TOKEN:-${2:-}}"
PROJECT_ID="${PROJECT_ID:-${3:-}}"

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SKILL_FILE="$SKILL_DIR/SKILL.md"
SYNC_MARKER="<!-- LEARNINGS SYNC -->"

if [[ -z "$AUTH_TOKEN" ]]; then
  echo "Error: AUTH_TOKEN is required (env var or second argument)" >&2
  exit 1
fi

if [[ -z "$PROJECT_ID" ]]; then
  echo "Error: PROJECT_ID is required (env var or third argument)" >&2
  exit 1
fi

if [[ ! -f "$SKILL_FILE" ]]; then
  echo "Error: SKILL.md not found at $SKILL_FILE" >&2
  exit 1
fi

echo "Fetching learnings tagged 'skill-improvement'..."

RESPONSE=$(curl -s "${API_URL}/api/learnings?project_id=${PROJECT_ID}&tag=skill-improvement" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -H "Accept: application/json")

# Extract learnings content
LEARNINGS=$(echo "$RESPONSE" | jq -r '.data[]?.content // empty' 2>/dev/null)

if [[ -z "$LEARNINGS" ]]; then
  echo "No new learnings found with tag 'skill-improvement'."
  exit 0
fi

COUNT=$(echo "$LEARNINGS" | wc -l | tr -d ' ')
echo "Found $COUNT learnings to sync."

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# Build the sync block
SYNC_BLOCK="

$SYNC_MARKER
## Synced Learnings ($TIMESTAMP)

"

while IFS= read -r learning; do
  [[ -z "$learning" ]] && continue
  SYNC_BLOCK+="- $learning
"
done <<< "$LEARNINGS"

# Check if there's already a sync section and replace it, or append
if grep -q "$SYNC_MARKER" "$SKILL_FILE"; then
  # Remove old sync section (everything from marker to end of file)
  sed -i.bak "/$SYNC_MARKER/,\$d" "$SKILL_FILE"
  rm -f "$SKILL_FILE.bak"
fi

# Append new sync block
echo "$SYNC_BLOCK" >> "$SKILL_FILE"

echo "SKILL.md updated with $COUNT learnings (synced at $TIMESTAMP)."
