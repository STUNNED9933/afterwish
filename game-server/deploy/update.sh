#!/usr/bin/env bash
# Update the server world to the latest game (run by the deploy workflow, or by hand as root).
# Players get their latest save and a "restarting" message, then can rejoin a few seconds later.
set -euo pipefail
# (0.60) all in one function, read in full before it runs: this script replaces itself (git reset)
main() {
# (2.2.0) a copy of the player data first (backup.sh, as it was before this update); no copy, no update
if [ -f /opt/afterwish/game-server/deploy/backup.sh ]; then
  bash /opt/afterwish/game-server/deploy/backup.sh || { echo "Backing up the player data failed, so the server was not updated."; exit 1; }
fi
cd /opt/afterwish
# the files belong to the game's own user; git is run here by root, so tell git that is fine
git config --global --get-all safe.directory | grep -qx /opt/afterwish || git config --global --add safe.directory /opt/afterwish
git fetch --depth 1 origin main
git reset --hard origin/main
cd game-server && npm ci --omit=dev
chown -R afterwish:afterwish /opt/afterwish
# the service file can change with the game (0.57: a folder for accounts); install it if it did
if ! cmp -s /opt/afterwish/game-server/deploy/afterwish.service /etc/systemd/system/afterwish.service; then
  cp /opt/afterwish/game-server/deploy/afterwish.service /etc/systemd/system/afterwish.service
  systemctl daemon-reload
fi
# (0.60) the Weekly Echo boards' address (passed by the deploy workflow): kept in the env file, so the
# server world can reward online characters for taking part. Only a plain https address is accepted.
BOARDS="${1:-}"
if [[ "$BOARDS" =~ ^https://[A-Za-z0-9.-]+(/[A-Za-z0-9._/-]*)?$ ]] && [ -f /etc/afterwish.env ]; then
  if grep -q '^TRIAL_API_URL=' /etc/afterwish.env; then
    sed -i "s#^TRIAL_API_URL=.*#TRIAL_API_URL=${BOARDS}#" /etc/afterwish.env
  else
    printf 'TRIAL_API_URL=%s\n' "$BOARDS" >> /etc/afterwish.env
  fi
fi
# (2.18.2) the owner's settings kept in the repository (server-settings.env): public or not, the owner's account,
# the player limit. Never fatal: a bad value is skipped and said.
if [ -f /opt/afterwish/game-server/deploy/apply-settings.sh ]; then
  bash /opt/afterwish/game-server/deploy/apply-settings.sh || echo "The repository's settings could not be applied; the server keeps its own."
fi
systemctl restart afterwish
# (2.18.3) the Cloudflare firewall lock, if the repository's settings ask for it (server-settings.env CLOUDFLARE_LOCK).
# The lock script checks everything itself and undoes itself on failure; whatever it says, the update has succeeded.
LOCK="$(grep -E '^CLOUDFLARE_LOCK=' /opt/afterwish/game-server/deploy/server-settings.env 2>/dev/null | tail -n 1 | cut -d= -f2- | tr -d '\r' | sed 's/[[:space:]]*$//' || true)"
if [[ "$LOCK" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]]; then
  sleep 8 # (the game is starting again)
  bash /opt/afterwish/game-server/deploy/cloudflare-lock.sh "$LOCK" || echo "The Cloudflare lock was not applied (see above); the web ports are as they were."
elif [ "$LOCK" = "off" ]; then
  bash /opt/afterwish/game-server/deploy/cloudflare-lock.sh unlock --undo || true
fi
echo "Updated to $(git -C /opt/afterwish log -1 --format=%h) and restarted."
# (2.20.1) The server measures itself, if the repository's settings ask (server-settings.env MEASURE=1): how long one
# step of the world takes on THIS machine with 8, 24 and 40 simulated players (tools/perf/serverbench.mjs). It runs
# beside the game at the lowest priority for about a minute, changes nothing, and its lines are in the update's log.
# A step has 16.7 ms: an average under about 9 leaves room (docs/ops/server-runbook.md, section 2).
if grep -qE '^MEASURE=1[[:space:]]*$' /opt/afterwish/game-server/deploy/server-settings.env 2>/dev/null; then
  echo "Measuring this server (about a minute; nothing is changed):"
  (cd /opt/afterwish && SECS=20 timeout 240 nice -n 19 node tools/perf/serverbench.mjs 8 24 40 2>&1 | tail -n 4) || echo "The measurement did not finish (the update itself has succeeded)."
fi

}
main "$@"
