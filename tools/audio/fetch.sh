#!/usr/bin/env bash
# Fetch the free recordings listed in tools/audio/sources.json into out/audio/<id>/ as mp3 (music at its bitrate in
# stereo, sounds in mono), with a manifest of what came from where. One source failing does not stop the rest.
#   tools/audio/fetch.sh [id ...]      (no ids: all of them)
set -u
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
want=" $* "
mkdir -p out/audio
echo '[' > out/audio/manifest.json
first=1
n=$(python3 -c "import json;print(len(json.load(open('tools/audio/sources.json'))['sources']))")
for i in $(seq 0 $((n - 1))); do
  get() { python3 -c "import json,sys;print(json.load(open('tools/audio/sources.json'))['sources'][$i].get('$1',''))"; }
  id=$(get id); kind=$(get kind); url=$(get url); scrape=$(get scrape); rate=$(get bitrate)
  if [ "$want" != "  " ] && [[ "$want" != *" $id "* ]]; then continue; fi
  dir="out/audio/$id"; mkdir -p "$dir" /tmp/dl
  if [ -z "$url" ] && [ -n "$scrape" ]; then
    # the page's own download link (its address has a hash in it that changes)
    url=$(curl -sL -m 60 -A "$UA" "$scrape" | grep -o '[^"'"'"' =(]*\.'"$kind" | head -1) # (the first .zip, or the first .mp3: the piece itself)
    case "$url" in /*) url="$(echo "$scrape" | grep -o 'https\?://[^/]*')$url" ;; esac
    echo "$id: found $url"
  fi
  if [ -z "$url" ]; then echo "$id: no address"; continue; fi
  raw="/tmp/dl/$id.$kind"
  page=$(get page)
  code=$(curl -sL -m 300 -A "$UA" -e "$page" -H "Accept: */*" -o "$raw" -w '%{http_code}' "$url")
  if [ ! -s "$raw" ]; then echo "$id: download failed (HTTP $code)"; continue; fi
  echo "$id: HTTP $code, $(stat -c %s "$raw") bytes, $(file -b "$raw" | cut -c1-60)"
  sha=$(sha256sum "$raw" | cut -d' ' -f1)
  files=""
  if [ "$kind" = "mp3" ]; then
    if ffmpeg -v error -y -i "$raw" -vn -ac 2 -b:a "${rate:-128k}" "$dir/$id.mp3"; then
      dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$dir/$id.mp3")
      files="{\"file\":\"$id.mp3\",\"seconds\":$dur}"
    else echo "$id: not audio"; continue; fi
  else
    rm -rf "/tmp/dl/$id" && mkdir -p "/tmp/dl/$id" && unzip -q -o "$raw" -d "/tmp/dl/$id" || { echo "$id: not a zip"; continue; }
    find "/tmp/dl/$id" -type f \( -iname '*license*' -o -iname '*.txt' \) -exec cp {} "$dir/" \; 2>/dev/null
    while IFS= read -r f; do
      name=$(basename "${f%.*}" | tr ' ' '_')
      if ffmpeg -v error -y -i "$f" -vn -ac 1 -b:a "${rate:-96k}" "$dir/$name.mp3" </dev/null; then
        dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$dir/$name.mp3")
        files="$files${files:+,}{\"file\":\"$name.mp3\",\"seconds\":$dur}"
      fi
    done < <(find "/tmp/dl/$id" -type f \( -iname '*.ogg' -o -iname '*.wav' -o -iname '*.mp3' \) | sort)
  fi
  [ $first = 1 ] || echo ',' >> out/audio/manifest.json
  first=0
  echo "{\"id\":\"$id\",\"from\":\"$url\",\"sha256\":\"$sha\",\"files\":[$files]}" >> out/audio/manifest.json
  echo "$id: ok ($(ls "$dir" | wc -l) files)"
done
echo ']' >> out/audio/manifest.json
