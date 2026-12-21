#!/usr/bin/env bash
# (2.18.1) Sets up the daily off-site copy (offsite.sh) in one go. Run on the game server, as root, from a terminal you
# opened like this on your own computer, so the Google sign-in page can open in your browser:
#
#   ssh -L 53682:localhost:53682 root@play.stunnedgames.net
#   bash /opt/afterwish/game-server/deploy/offsite-setup.sh
#
# It installs rclone, asks for a Google client ID and secret (yours, made in two minutes: docs/ops/server-runbook.md
# 4f; they are typed here and kept only in root's rclone file on this server), prints a link to sign in with the studio's
# Google account, sends the first copy, and sets the daily run. Run it again any time: it skips what is already done.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 2; }
HERE="$(cd "$(dirname "$0")" && pwd)"
REMOTE_NAME="${OFFSITE_REMOTE_NAME:-drive}"
CRON="${AFTERWISH_CRON_FILE:-/etc/cron.d/afterwish-offsite}"
say() { printf '== %s\n' "$*"; }

if ! command -v rclone >/dev/null; then say "Installing rclone"; apt-get update -qq && apt-get install -y -qq rclone; fi

if rclone listremotes 2>/dev/null | grep -qxF "$REMOTE_NAME:"; then
  say "Google Drive is already connected (rclone remote '$REMOTE_NAME')."
else
  say "Connecting Google Drive"
  echo "   You need a client ID and a client secret from the Google Cloud console (the setup page has the clicks)."
  echo "   They are typed here, on your server, and go nowhere else."
  read -r -p "   Client ID (ends in .apps.googleusercontent.com): " CID
  read -r -s -p "   Client secret (hidden as you paste): " CSEC; echo
  case "$CID" in *.apps.googleusercontent.com) ;; *) echo "   That does not look like a client ID. Nothing was changed."; exit 1;; esac
  [ -n "$CSEC" ] || { echo "   No secret given. Nothing was changed."; exit 1; }
  echo
  echo "   A link starting http://127.0.0.1:53682/ comes next. Open it in your browser, sign in with the STUDIO's"
  echo "   Google account (not a personal one) and press Allow. If the page does not load, this terminal was not"
  echo "   opened with:  ssh -L 53682:localhost:53682 root@...   (close it, open it that way, run this again)."
  echo
  # scope drive.file: rclone can see and change only the files it put there itself, nothing else in the Drive
  # (key and value as separate words: the form every rclone version takes)
  rclone config create "$REMOTE_NAME" drive client_id "$CID" client_secret "$CSEC" scope drive.file config_is_local true >/dev/null || true
  unset CSEC
  chmod 600 "$(rclone config file | tail -n 1)" 2>/dev/null || true
  # connected means Drive answers, not only that a remote by that name was written
  if ! rclone lsd "$REMOTE_NAME:" >/dev/null 2>&1; then
    rclone config delete "$REMOTE_NAME" >/dev/null 2>&1 || true
    echo "   The sign-in did not finish, so nothing was kept. Run this again; or do it by hand with:  rclone config"
    echo "   (n, name: $REMOTE_NAME, storage: drive, paste the client ID and secret, scope: drive.file, then y to the browser question)"
    exit 1
  fi
fi

say "Sending the first copy"
bash "$HERE/offsite.sh"

say "Setting the daily run (03:23 Singapore time)"
printf '%s\n' '# (2.18.1) the daily off-site copy of the players'"'"' data (game-server/deploy/offsite.sh)' "23 19 * * * root bash $HERE/offsite.sh >> /var/log/afterwish-offsite.log 2>&1" > "$CRON"
chmod 644 "$CRON"
say "Done. Every day a copy goes to Google Drive, folder \"Afterwish backups\"."
echo "   See it:      bash $HERE/offsite.sh --check      or \"offsite\" on https://play.stunnedgames.net/health"
echo "   Stop it:     rm $CRON"
