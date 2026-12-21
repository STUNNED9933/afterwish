#!/usr/bin/env bash
# (2.18.2) Writes the owner's settings from the repository (server-settings.env, beside this file) into the server's
# env file. Run by update.sh on every update, before the restart. Only the three names below are ever touched, each
# only with a value of the right shape; anything else in either file is left exactly as it is. A value that does not
# fit is skipped with a line saying so: a typo in the repository must never stop an update or open a server by mistake.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SETTINGS="${AFTERWISH_SETTINGS_FILE:-$HERE/server-settings.env}"
ENV_FILE="${AFTERWISH_ENV_FILE:-/etc/afterwish.env}"
[ -f "$SETTINGS" ] || exit 0
[ -f "$ENV_FILE" ] || { echo "No $ENV_FILE yet: settings not applied."; exit 0; }
value() { grep -E "^$1=" "$SETTINGS" | tail -n 1 | cut -d= -f2- | tr -d '\r' | sed 's/[[:space:]]*$//' || true; }
have() { grep -E "^$1=" "$ENV_FILE" | tail -n 1 | cut -d= -f2- || true; }
put() { # put KEY VALUE ('' removes the line)
  [ "$(have "$1")" = "$2" ] && return 0
  sed -i "/^$1=/d" "$ENV_FILE"
  [ -z "$2" ] || printf '%s=%s\n' "$1" "$2" >> "$ENV_FILE"
  echo "Setting: $1 is now ${2:-unset}."
}
v="$(value AFTERWISH_PUBLIC)"
case "$v" in "") ;; 1) put AFTERWISH_PUBLIC 1;; 0) put AFTERWISH_PUBLIC "";; *) echo "Setting skipped: AFTERWISH_PUBLIC must be 1, 0 or empty (it is '$v').";; esac
v="$(value AFTERWISH_ADMINS)"
if [ -n "$v" ]; then
  if [[ "$v" =~ ^[A-Za-z0-9_-]{4,64}(,[A-Za-z0-9_-]{4,64}){0,9}$ ]]; then put AFTERWISH_ADMINS "$v"; else echo "Setting skipped: AFTERWISH_ADMINS must be account ids with commas between and no spaces."; fi
fi
v="$(value MAX_PLAYERS)"
if [ -n "$v" ]; then
  if [[ "$v" =~ ^[0-9]{1,3}$ ]] && [ "$v" -ge 8 ] && [ "$v" -le 200 ]; then put MAX_PLAYERS "$v"; else echo "Setting skipped: MAX_PLAYERS must be a number from 8 to 200 (it is '$v')."; fi
fi
exit 0
