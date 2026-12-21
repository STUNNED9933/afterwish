#!/usr/bin/env bash
# (2.18.0) Lock this server's web ports to Cloudflare, so an attack cannot go around it.
#
# Run on the game server, as root, AFTER the domain's DNS has moved to Cloudflare and the `play` record is proxied
# (orange cloud) with SSL/TLS set to Full (strict). docs/ops/server-runbook.md, section 4c, has every step before this.
#
#   bash /opt/afterwish/game-server/deploy/cloudflare-lock.sh play.stunnedgames.net          lock
#   bash /opt/afterwish/game-server/deploy/cloudflare-lock.sh play.stunnedgames.net --check  only look, change nothing
#   bash /opt/afterwish/game-server/deploy/cloudflare-lock.sh play.stunnedgames.net --undo   open 80 and 443 to all again
#
# What it does: checks the name really answers through Cloudflare and that this server still has a valid certificate
# with time left; allows ports 80 and 443 from Cloudflare's published address ranges only (SSH is never touched);
# tells the game to believe Cloudflare's visitor-address header (BEHIND_CLOUDFLARE=1); and checks the game still
# answers. If the last check fails it puts everything back by itself.
#
# It refuses to lock while the name does not go through Cloudflare: locking then would shut every player out.
# Run it again whenever you like: it replaces its own rules (Cloudflare's ranges change rarely; monthly is plenty).
set -euo pipefail

DOMAIN="${1:-}"; MODE="${2:-lock}"
ENV_FILE="${AFTERWISH_ENV_FILE:-/etc/afterwish.env}"
TAG="afterwish-cloudflare"
[ -n "$DOMAIN" ] || { echo "Usage: $0 <domain> [--check|--undo]"; exit 2; }
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 2; }
command -v ufw >/dev/null || { echo "ufw is not installed (setup.sh installs it)."; exit 2; }

say() { printf '== %s\n' "$*"; }
ranges() {
  # Cloudflare's own published lists. Each line must look like an address range, or nothing is trusted.
  local out
  out="$(curl -fsS --max-time 15 https://www.cloudflare.com/ips-v4; echo; curl -fsS --max-time 15 https://www.cloudflare.com/ips-v6)" || return 1
  echo "$out" | grep -E '^[0-9a-fA-F:.]+/[0-9]{1,3}$' || return 1
}
through_cloudflare() { curl -fsS --max-time 15 -o /dev/null -D - "https://$DOMAIN/health" | grep -qi '^cf-ray:'; }
health_ok() { curl -fsS --max-time 15 "https://$DOMAIN/health" | grep -q '"ok":true'; }
origin_cert_days() {
  # the certificate this machine itself presents (asked directly, not through Cloudflare)
  local end
  end="$(echo | openssl s_client -connect 127.0.0.1:443 -servername "$DOMAIN" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)" || true
  [ -n "$end" ] || { echo -1; return; }
  echo $(( ( $(date -d "$end" +%s) - $(date +%s) ) / 86400 ))
}
drop_ours() {
  # remove every rule this script added (they carry its comment), highest number first so numbers stay valid
  ufw status numbered | { grep "$TAG" || true; } | sed -E 's/^\[ *([0-9]+)\].*/\1/' | sort -rn | while read -r n; do ufw --force delete "$n" >/dev/null; done
}
open_all() { ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; }
close_all() { ufw --force delete allow 80/tcp >/dev/null 2>&1 || true; ufw --force delete allow 443/tcp >/dev/null 2>&1 || true; }
set_env() { # set_env KEY VALUE ('' removes it)
  touch "$ENV_FILE"; sed -i "/^$1=/d" "$ENV_FILE"; [ -z "$2" ] || echo "$1=$2" >> "$ENV_FILE"
}
undo() {
  say "Opening ports 80 and 443 to everyone again"
  open_all; drop_ours; set_env BEHIND_CLOUDFLARE ''; systemctl restart afterwish
  say "Undone. The server is reachable directly again (and no longer protected by Cloudflare's firewall rule)."
}

if [ "$MODE" = "--undo" ]; then undo; exit 0; fi

say "Checking $DOMAIN"
cf=0; for _ in 1 2 3 4 5; do if through_cloudflare; then cf=1; break; fi; sleep 3; done # (a game just restarted may take a moment)
if [ "$cf" = 1 ]; then echo "   answers through Cloudflare: yes"; else
  echo "   answers through Cloudflare: NO"
  echo "   The name does not go through Cloudflare yet (no cf-ray header). Finish section 4c of the runbook first:"
  echo "   the play record must be proxied (orange cloud). Nothing was changed."
  exit 1
fi
DAYS="$(origin_cert_days)"
echo "   this server's own certificate: $DAYS days left"
if [ "$DAYS" -lt 15 ]; then
  echo "   Under 15 days (or none): Caddy has not renewed it. Fix that before locking (journalctl -u caddy | tail -40),"
  echo "   or Cloudflare's Full (strict) will refuse the server when it runs out. Nothing was changed."
  exit 1
fi
R="$(ranges)" || { echo "   Could not read Cloudflare's address lists. Nothing was changed."; exit 1; }
N="$(echo "$R" | wc -l)"
echo "   Cloudflare address ranges read: $N"
[ "$N" -ge 10 ] || { echo "   Too few to be right. Nothing was changed."; exit 1; }
if [ "$MODE" = "--check" ]; then say "Check only: ready to lock. Run again without --check."; exit 0; fi

say "Allowing 80 and 443 from Cloudflare only (SSH untouched)"
drop_ours
while read -r cidr; do ufw allow proto tcp from "$cidr" to any port 80,443 comment "$TAG" >/dev/null; done <<< "$R"
close_all
set_env BEHIND_CLOUDFLARE 1
systemctl restart afterwish
# the game takes a few seconds to start: up to half a minute for it to answer through Cloudflare
up=0; for _ in 1 2 3 4 5 6 7 8 9 10; do sleep 3; if health_ok && through_cloudflare; then up=1; break; fi; done
if [ "$up" = 1 ]; then
  say "Locked. $DOMAIN answers through Cloudflare, and this server no longer answers the web directly."
  echo "   Check from your own computer that this now FAILS (it should hang, then time out):"
  echo "     curl -m 8 -k https://$(hostname -I 2>/dev/null | cut -d" " -f1)/health"
  echo "   To go back: $0 $DOMAIN --undo"
else
  echo "!! The game did not answer through Cloudflare after locking. Putting everything back."
  undo
  exit 1
fi
