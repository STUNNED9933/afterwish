#!/usr/bin/env bash
# (1.71.5) Fetch the free models and textures (1.74.22: FBX and OBJ kept too, to convert here; 1.74.26: and .blend) listed in tools/assets/sources.json into out/assets/<id>/, as they are
# (a .glb, a picture, or the pictures and models out of a zip), with a manifest of what came from where. Nothing fetched
# is run. One source failing does not stop the rest.   tools/assets/fetch.sh [id ...]   (no ids: all of them)
set -u
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
want=" $* "
mkdir -p out/assets /tmp/dl
echo '[' > out/assets/manifest.json
first=1
n=$(python3 -c "import json;print(len(json.load(open('tools/assets/sources.json'))['sources']))")
for i in $(seq 0 $((n - 1))); do
  get() { python3 -c "import json;print(json.load(open('tools/assets/sources.json'))['sources'][$i].get('$1',''))"; }
  id=$(get id); kind=$(get kind); url=$(get url); scrape=$(get scrape); page=$(get page)
  if [ "$want" != "  " ] && [[ "$want" != *" $id "* ]]; then continue; fi
  dir="out/assets/$id"; mkdir -p "$dir"
  urls="$url"
  if [ -z "$urls" ] && [ -n "$scrape" ]; then
    # every file of that kind the page offers (OpenGameArt: under /sites/default/files/), at most six
    urls=$(curl -sL -m 60 -A "$UA" "$scrape" | grep -oiE "(https?://opengameart\.org)?/sites/default/files/[^\"' <>]*\.$kind" | sed 's#^/sites#https://opengameart.org/sites#' | sort -u | head -6)
  fi
  [ -n "$urls" ] || { echo "$id: no address"; continue; }
  files=""
  while IFS= read -r u; do
    [ -n "$u" ] || continue
    name=$(basename "$u" | sed 's/%20/_/g; s/[^A-Za-z0-9._-]/_/g')
    raw="/tmp/dl/$id-$name"
    code=$(curl -sL -m 300 -A "$UA" -e "$page" -o "$raw" -w '%{http_code}' "$u")
    if [ ! -s "$raw" ]; then echo "$id: $u failed (HTTP $code)"; continue; fi
    echo "$id: $u HTTP $code, $(stat -c %s "$raw") bytes, $(file -b "$raw" | cut -c1-60)"
    sha=$(sha256sum "$raw" | cut -d' ' -f1)
    if [ "$kind" = "zip" ]; then
      rm -rf "/tmp/dl/$id" && mkdir -p "/tmp/dl/$id" && unzip -q -o "$raw" -d "/tmp/dl/$id" || { echo "$id: not a zip"; continue; }
      (cd "/tmp/dl/$id" && find . -type f | sort) > "$dir/_list.txt" # (every file in the pack, to see what it holds)
      pick=$(get pick)
      while IFS= read -r f; do rel="${f#/tmp/dl/$id/}"; b=$(echo "$rel" | tr ' /' '__'); cp "$f" "$dir/$b"; files="$files${files:+,}{\"file\":\"$b\",\"from\":\"$u\",\"sha256\":\"$sha\"}"; done < <(find "/tmp/dl/$id" -type f \( -iname '*.png' -o -iname '*.jpg' -o -iname '*.glb' -o -iname '*.gltf' -o -iname '*.bin' -o -iname '*.fbx' -o -iname '*.obj' -o -iname '*.mtl' -o -iname '*.blend' -o -iname '*license*' -o -iname '*.txt' \) | { if [ -n "$pick" ]; then grep -iE "$pick"; else cat; fi; } | head -320)
    else
      cp "$raw" "$dir/$name"; files="$files${files:+,}{\"file\":\"$name\",\"from\":\"$u\",\"sha256\":\"$sha\"}"
    fi
  done <<< "$urls"
  [ $first = 1 ] || echo ',' >> out/assets/manifest.json
  first=0
  echo "{\"id\":\"$id\",\"page\":\"$page\",\"files\":[$files]}" >> out/assets/manifest.json
  echo "$id: $(ls "$dir" | wc -l) files"
done
echo ']' >> out/assets/manifest.json
