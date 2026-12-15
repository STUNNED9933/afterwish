#!/usr/bin/env bash
# (2.2.0) A copy of the server world's player data before every update (run by update.sh before it fetches the new
# game, or by hand as root). The accounts are written whole and renamed into place, so a copy taken while the world runs is
# a sound one. Feedback uploads are left out (they can be large, and are not players' progress). The newest 20 copies
# are kept. If the copy can't be made, this fails, and the workflow does not update that server.
# To restore one (by hand, as root): systemctl stop afterwish; mv /var/lib/afterwish /var/lib/afterwish.before-restore;
#   tar -xzf /var/lib/afterwish-backups/<file> -C /var/lib; chown -R afterwish:afterwish /var/lib/afterwish;
#   systemctl start afterwish
set -euo pipefail
SRC_PARENT=/var/lib
SRC_NAME=afterwish
DEST=/var/lib/afterwish-backups
KEEP=20
if [ ! -d "$SRC_PARENT/$SRC_NAME" ]; then echo "No player data at $SRC_PARENT/$SRC_NAME: nothing to copy."; exit 0; fi
mkdir -p "$DEST"
chmod 700 "$DEST"
# room for it: at least twice the data's size free
need=$(du -sk --exclude=feedback-files "$SRC_PARENT/$SRC_NAME" | cut -f1)
free=$(df -Pk "$DEST" | awk 'NR==2 {print $4}')
if [ "$free" -lt $((need * 2 + 10240)) ]; then echo "Not enough disk space for a backup (${free} KB free, ${need} KB of data)."; exit 1; fi
STAMP=$(date -u +%Y%m%d-%H%M%S)
SHA=$(git -C /opt/afterwish log -1 --format=%h 2>/dev/null || echo unknown)
OUT="$DEST/afterwish-$STAMP-before-$SHA.tar.gz"
tar -czf "$OUT.part" --exclude="$SRC_NAME/feedback-files" -C "$SRC_PARENT" "$SRC_NAME"
gzip -t "$OUT.part"
mv "$OUT.part" "$OUT"
chmod 600 "$OUT"
# the newest $KEEP copies stay
ls -1t "$DEST"/afterwish-*.tar.gz | tail -n +$((KEEP + 1)) | xargs -r rm -f --
echo "Backed up the player data to $OUT ($(du -h "$OUT" | cut -f1))."
