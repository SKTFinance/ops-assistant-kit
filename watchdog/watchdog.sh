#!/usr/bin/env bash
# Keeps one long-running assistant session alive inside tmux.
# Run it from cron every minute:   * * * * * /path/to/watchdog.sh
#
# Lessons built in:
#  - match the process by its full path; a pattern anchored on the bare command
#    name misses binaries started via an absolute path and causes restart loops
#  - never restart more than MAX_RESTARTS times per hour; a session that dies
#    right after start has a cause the watchdog cannot fix
set -euo pipefail
SESSION="${SESSION:-assistant}"
START_CMD="${START_CMD:?set START_CMD to the command that starts the session}"
MATCH="${MATCH:-$START_CMD}"                 # pattern for pgrep -f
MAX_RESTARTS="${MAX_RESTARTS:-3}"
STATE_DIR="${STATE_DIR:-$HOME/.local/state/ops-assistant-kit}"
LOG="$STATE_DIR/watchdog.log"
mkdir -p "$STATE_DIR"

log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" >> "$LOG"; }

if tmux has-session -t "$SESSION" 2>/dev/null && pgrep -f -- "$MATCH" >/dev/null; then
  exit 0
fi

HOUR_FILE="$STATE_DIR/restarts-$(date -u +%Y%m%d%H)"
COUNT=$(cat "$HOUR_FILE" 2>/dev/null || echo 0)
if [ "$COUNT" -ge "$MAX_RESTARTS" ]; then
  log "session down, but $COUNT restarts this hour already; not restarting"
  exit 1
fi
echo $((COUNT + 1)) > "$HOUR_FILE"
find "$STATE_DIR" -name 'restarts-*' -mmin +180 -delete 2>/dev/null || true

tmux kill-session -t "$SESSION" 2>/dev/null || true
tmux new-session -d -s "$SESSION" "$START_CMD"
log "restarted session '$SESSION' (restart $((COUNT + 1)) this hour)"
