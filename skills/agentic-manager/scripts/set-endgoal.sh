#!/usr/bin/env bash
# set-endgoal.sh — create a single ACTIVE endgoal for a project.
#
# Usage:
#   ENDGOAL_KEY="auth-hardening-v1" \
#   AM_API_BASE=https://api.agenticmanager.io/api \
#   AM_PROJECT_ID=<uuid> \
#   AM_AUTH_TOKEN=<jwt> \
#   ./set-endgoal.sh "Ship production-ready JWT auth with lockout and full regression coverage."
#
# Optional env:
#   ENDGOAL_KEY            Stable key stored in metadata
#   ENDGOAL_TITLE          Endgoal title (default: derived from text)
#   ENDGOAL_DESCRIPTION    Endgoal description (default: input text)
#   ENDGOAL_ACCEPTANCE     Acceptance criteria text
#
# Requires: curl, jq

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: ./set-endgoal.sh \"<endgoal description>\"" >&2
  exit 1
fi

API_BASE="${AM_API_BASE:-${API_BASE:-https://api.agenticmanager.io/api}}"
PROJECT_ID="${AM_PROJECT_ID:-${PROJECT_ID:-}}"
AUTH_TOKEN="${AM_AUTH_TOKEN:-${AUTH_TOKEN:-}}"
AUTH_HEADER_INPUT="${AM_AUTH_HEADER:-${AUTH_HEADER:-}}"
ENDGOAL_TEXT="$1"
ENDGOAL_KEY="${ENDGOAL_KEY:-}"
ENDGOAL_TITLE="${ENDGOAL_TITLE:-}"
ENDGOAL_DESCRIPTION="${ENDGOAL_DESCRIPTION:-$ENDGOAL_TEXT}"
ENDGOAL_ACCEPTANCE="${ENDGOAL_ACCEPTANCE:-}"

if [[ -z "$PROJECT_ID" ]]; then
  echo "Error: AM_PROJECT_ID/PROJECT_ID is required" >&2
  exit 1
fi

if [[ -z "$AUTH_TOKEN" && -n "$AUTH_HEADER_INPUT" ]]; then
  AUTH_TOKEN="${AUTH_HEADER_INPUT#Authorization: Bearer }"
fi

if [[ -z "$AUTH_TOKEN" ]]; then
  echo "Error: AM_AUTH_TOKEN/AUTH_TOKEN (or AM_AUTH_HEADER/AUTH_HEADER) is required" >&2
  exit 1
fi

if [[ -z "$ENDGOAL_KEY" ]]; then
  ENDGOAL_KEY=$(printf '%s' "$ENDGOAL_TEXT" \
    | tr '[:upper:]' '[:lower:]' \
    | tr -cs 'a-z0-9' '-' \
    | sed 's/^-//; s/-$//' \
    | cut -c1-48)
fi

if [[ -z "$ENDGOAL_TITLE" ]]; then
  ENDGOAL_TITLE=$(printf '%s' "$ENDGOAL_TEXT" | cut -c1-120)
fi

AUTH_HEADER="Authorization: Bearer ${AUTH_TOKEN}"

payload=$(jq -n \
  --arg project_id "$PROJECT_ID" \
  --arg title "$ENDGOAL_TITLE" \
  --arg description "$ENDGOAL_DESCRIPTION" \
  --arg acceptance "$ENDGOAL_ACCEPTANCE" \
  --arg key "$ENDGOAL_KEY" \
  '{
    project_id: $project_id,
    title: $title,
    description: $description,
    status: "ACTIVE",
    acceptance_criteria: (if $acceptance == "" then null else $acceptance end),
    metadata: {
      key: $key,
      source: "set-endgoal.sh"
    }
  }')

response=$(curl -fsS -X POST "${API_BASE}/endgoals" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d "$payload")

id=$(printf '%s' "$response" | jq -r '.data.id // empty')
status=$(printf '%s' "$response" | jq -r '.data.status // empty')

if [[ -z "$id" ]]; then
  echo "Error: failed to create ACTIVE endgoal" >&2
  echo "$response" >&2
  exit 1
fi

echo "Active endgoal set successfully:"
echo "- endgoal_id: $id"
echo "- status: $status"
echo "- key: ${ENDGOAL_KEY:-<none>}"
echo "- project_id: $PROJECT_ID"
echo
echo "Use this ID for ticket association (endgoal_id field) when creating tasks."
