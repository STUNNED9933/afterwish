#!/usr/bin/env bash
# (2.18.1) A copy of the players' data somewhere that is not this server, every day.
# Ko Ko, 22 December 2026: "i like the idea of redundant data bases to add a layer of protection for users' data".
# Until now every copy lived with the same provider as the server (backup.sh's copies on its disk, Vultr's own
# backups): losing that account, or the machine with its disk, would have lost every hero. This makes a fresh copy
# and puts it in the studio's Google Drive with rclone. Set up once with offsite-setup.sh; run by cron after that.
#
#   bash /opt/afterwish/game-server/deploy/offsite.sh            make a copy and send it
#   bash /opt/afterwish/game-server/deploy/offsite.sh --check    what is in Drive, and how old the newest is
#
# The copy is the same as backup.sh's (accounts and heroes; feedback uploads left out), named
# afterwish-<date>-daily.tar.gz. Copies in Drive are kept 90 days, and never fewer than the newest 30: nothing is
# removed there unless today's upload was checked first, so a server that stops sending never empties its own archive.
# What happened is written to <data>/offsite.json, which the game's /health shows ("offsite": hours since the last good
# copy), so it can be checked from a phone.
# To restore from one: download it from Drive, copy it to the server, then the steps at the top of backup.sh.
set -euo pipefail

SRC_PARENT="${AFTERWISH_SRC_PARENT:-/var/lib}"
SRC_NAME=afterwish
WORK="${AFTERWISH_OFFSITE_DIR:-/var/lib/afterwish-offsite}"
REMOTE="${OFFSITE_REMOTE:-drive:Afterwish backups}"
KEEP_DAYS=90      # copies in Drive older than this go...
KEEP_MIN=30       # ...but only while more than this many are there
KEEP_LOCAL=3      # the newest few stay on this disk too
STATUS="$SRC_PARENT/$SRC_NAME/offsite.json"
NOW_MS=$(($(date +%s) * 1000))

last_ok() { grep -o '"lastOk":[0-9]*' "$STATUS" 2>/dev/null | cut -d: -f2 || true; }
write_status() { # ok(true|false) lastOk text file bytes copies
  local tmp="$STATUS.tmp"
  printf '{"ok":%s,"at":%s,"lastOk":%s,"note":"%s","file":"%s","bytes":%s,"copies":%s}\n' "$1" "$NOW_MS" "${2:-0}" "$(printf '%s' "$3" | tr -d '"\\\n' | cut -c1-160)" "$4" "${5:-0}" "${6:-0}" > "$tmp"
  chmod 644 "$tmp"; chown --reference="$SRC_PARENT/$SRC_NAME" "$tmp" 2>/dev/null || true
  mv "$tmp" "$STATUS"
}
fail() { echo "Off-site copy FAILED: $1"; [ -d "$SRC_PARENT/$SRC_NAME" ] && write_status false "$(last_ok)" "$1" "" 0 0; exit 1; }

command -v rclone >/dev/null || fail "rclone is not installed (run offsite-setup.sh)"
REMOTE_NAME="${REMOTE%%:*}:"
rclone listremotes 2>/dev/null | grep -qxF "$REMOTE_NAME" || fail "rclone has no '$REMOTE_NAME' remote yet (run offsite-setup.sh)"
list() { rclone lsf "$REMOTE" --files-only --format sp --separator ';' --include 'afterwish-*-daily.tar.gz' 2>/dev/null || true; }

if [ "${1:-}" = "--check" ]; then
  L="$(list)"; n=$(printf '%s' "$L" | grep -c . || true)
  echo "$n copies in $REMOTE"
  printf '%s\n' "$L" | sort -t';' -k2 | tail -3 | awk -F';' 'NF==2 {printf "   %s  (%s bytes)\n", $2, $1}'
  ok=$(last_ok); [ -n "$ok" ] && [ "$ok" -gt 0 ] && echo "last good copy: $(( (NOW_MS - ok) / 3600000 )) hours ago"
  exit 0
fi

[ -d "$SRC_PARENT/$SRC_NAME" ] || { echo "No player data at $SRC_PARENT/$SRC_NAME: nothing to copy."; exit 0; }
mkdir -p "$WORK"; chmod 700 "$WORK"
need=$(du -sk --exclude=feedback-files "$SRC_PARENT/$SRC_NAME" | cut -f1)
free=$(df -Pk "$WORK" | awk 'NR==2 {print $4}')
[ "$free" -ge $((need * 2 + 10240)) ] || fail "not enough disk space (${free} KB free, ${need} KB of data)"

NAME="afterwish-$(date -u +%Y%m%d-%H%M%S)-daily.tar.gz"
OUT="$WORK/$NAME"
# (the accounts are written whole and renamed into place, so a copy taken while the world runs is a sound one: backup.sh)
tar -czf "$OUT.part" --exclude="$SRC_NAME/feedback-files" --exclude="$SRC_NAME/offsite.json*" -C "$SRC_PARENT" "$SRC_NAME" || fail "could not pack the data"
gzip -t "$OUT.part" || fail "the packed copy does not read back"
mv "$OUT.part" "$OUT"; chmod 600 "$OUT"
BYTES=$(stat -c %s "$OUT")

rclone copy "$OUT" "$REMOTE" --retries 3 --low-level-retries 5 || fail "the upload did not go through (rclone copy)"
# there, and whole: the name with the same size in the remote's own listing
L="$(list)"
printf '%s\n' "$L" | grep -qxF "$BYTES;$NAME" || fail "uploaded, but Drive does not list $NAME at $BYTES bytes"
COPIES=$(printf '%s' "$L" | grep -c . || true)

# only now, with today's copy checked: let go of old ones, in Drive and here
if [ "$COPIES" -gt "$KEEP_MIN" ]; then rclone delete "$REMOTE" --min-age "${KEEP_DAYS}d" --include 'afterwish-*-daily.tar.gz' || true; fi
ls -1t "$WORK"/afterwish-*-daily.tar.gz 2>/dev/null | tail -n +$((KEEP_LOCAL + 1)) | xargs -r rm -f --
write_status true "$NOW_MS" "ok" "$NAME" "$BYTES" "$COPIES"
echo "Off-site copy sent: $NAME ($BYTES bytes); $COPIES copies in $REMOTE."
