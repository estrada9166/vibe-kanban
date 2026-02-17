#!/usr/bin/env bash
# bootstrap-runtime.sh — Resolve portable Agentic Manager runtime variables.
#
# Usage:
#   AM_API_BASE=https://api.agenticmanager.io/api \
#   AM_USERNAME=<username> \
#   AM_PASSWORD=<password> \
#   AM_PROJECT_NAME=<project-name> \
#   ./bootstrap-runtime.sh
#
# Optional env:
#   AM_AUTH_TOKEN / AUTH_TOKEN       Use existing token instead of login
#   AM_PROJECT_ID / PROJECT_ID       Use known project UUID directly
#   AM_PROJECT_SLUG / PROJECT_SLUG   Prefer project with this slug
#   AM_PROJECT_NAME / PROJECT_NAME   Prefer project with this name (or create when not found)
#   OUTPUT_ENV_FILE                  Persist exports (example: ./.agentic-manager.env)
#
# Requires: curl, jq

set -euo pipefail

API_BASE="${AM_API_BASE:-${API_BASE:-https://api.agenticmanager.io/api}}"
USERNAME="${AM_USERNAME:-${USERNAME:-}}"
PASSWORD="${AM_PASSWORD:-${PASSWORD:-}}"
PROJECT_ID="${AM_PROJECT_ID:-${PROJECT_ID:-}}"
PROJECT_SLUG="${AM_PROJECT_SLUG:-${PROJECT_SLUG:-}}"
PROJECT_NAME="${AM_PROJECT_NAME:-${PROJECT_NAME:-}}"
OUTPUT_ENV_FILE="${OUTPUT_ENV_FILE:-}"

AUTH_TOKEN="${AM_AUTH_TOKEN:-${AUTH_TOKEN:-}}"
AUTH_HEADER_INPUT="${AM_AUTH_HEADER:-${AUTH_HEADER:-}}"

if [[ -z "$AUTH_TOKEN" && -n "$AUTH_HEADER_INPUT" ]]; then
  AUTH_TOKEN="${AUTH_HEADER_INPUT#Authorization: Bearer }"
fi

if [[ -z "$AUTH_TOKEN" ]]; then
  if [[ -z "$USERNAME" || -z "$PASSWORD" ]]; then
    echo "Error: provide AM_AUTH_TOKEN/AUTH_TOKEN, or AM_USERNAME + AM_PASSWORD" >&2
    exit 1
  fi

  login_payload=$(jq -n --arg username "$USERNAME" --arg password "$PASSWORD" '{username: $username, password: $password}')
  login_response=$(curl -fsS -X POST "$API_BASE/auth/login" \
    -H "Content-Type: application/json" \
    -d "$login_payload")

  AUTH_TOKEN=$(printf '%s' "$login_response" | jq -r '.token // empty')
  if [[ -z "$AUTH_TOKEN" ]]; then
    echo "Error: login succeeded without token. Response:" >&2
    echo "$login_response" >&2
    exit 1
  fi
fi

AUTH_HEADER="Authorization: Bearer $AUTH_TOKEN"

if [[ -z "$PROJECT_ID" ]]; then
  projects_response=$(curl -fsS "$API_BASE/projects?page=1&per_page=200" -H "$AUTH_HEADER")

  if [[ -n "$PROJECT_SLUG" ]]; then
    PROJECT_ID=$(printf '%s' "$projects_response" | jq -r --arg slug "$PROJECT_SLUG" '.data[] | select(.slug == $slug) | .id' | head -n 1)
  fi

  if [[ -z "$PROJECT_ID" && -n "$PROJECT_NAME" ]]; then
    PROJECT_ID=$(printf '%s' "$projects_response" | jq -r --arg name "$PROJECT_NAME" '.data[] | select(.name == $name) | .id' | head -n 1)
  fi

  if [[ -z "$PROJECT_ID" ]]; then
    PROJECT_ID=$(printf '%s' "$projects_response" | jq -r '.data[0].id // empty')
  fi

  if [[ -z "$PROJECT_ID" && -n "$PROJECT_NAME" ]]; then
    create_payload=$(jq -n --arg name "$PROJECT_NAME" '{name: $name}')
    create_response=$(curl -fsS -X POST "$API_BASE/projects" \
      -H "$AUTH_HEADER" \
      -H "Content-Type: application/json" \
      -d "$create_payload")
    PROJECT_ID=$(printf '%s' "$create_response" | jq -r '.data.id // empty')
  fi

  if [[ -z "$PROJECT_ID" ]]; then
    echo "Error: unable to resolve project ID. Provide AM_PROJECT_ID or AM_PROJECT_NAME." >&2
    exit 1
  fi
fi

echo "Resolved Agentic Manager runtime:"
echo "- AM_API_BASE=$API_BASE"
echo "- AM_PROJECT_ID=$PROJECT_ID"
echo "- token_length=${#AUTH_TOKEN}"
echo

echo "Export these in your shell:"
echo "export AM_API_BASE='$API_BASE'"
echo "export AM_PROJECT_ID='$PROJECT_ID'"
echo "export AM_AUTH_TOKEN='$AUTH_TOKEN'"
echo "export AM_AUTH_HEADER='Authorization: Bearer $AUTH_TOKEN'"

if [[ -n "$OUTPUT_ENV_FILE" ]]; then
  {
    echo "AM_API_BASE='$API_BASE'"
    echo "AM_PROJECT_ID='$PROJECT_ID'"
    echo "AM_AUTH_TOKEN='$AUTH_TOKEN'"
    echo "AM_AUTH_HEADER='Authorization: Bearer $AUTH_TOKEN'"
  } > "$OUTPUT_ENV_FILE"
  chmod 600 "$OUTPUT_ENV_FILE" || true
  echo
  echo "Wrote runtime exports to $OUTPUT_ENV_FILE"
fi

echo
echo "Startup check (rules endpoint):"
curl -fsS "$API_BASE/rules?project_id=$PROJECT_ID&is_active=true&view=agent" -H "$AUTH_HEADER" > /dev/null
echo "OK"

echo
echo "AGENTS.md default snippet:"
cat <<'SNIPPET'
## Default Runtime
Use `$agentic-manager` as the default execution runtime for implementation work.
Always set or confirm an active endgoal first, then run the autonomous loop: ticketize -> claim-next execution -> verify endgoal -> retry until achieved.
SNIPPET

echo
echo "Optional: set the first active endgoal now:"
cat <<'SNIPPET'
ENDGOAL_KEY="<goal-key>" ./scripts/set-endgoal.sh "<target outcome in one sentence>"
SNIPPET
