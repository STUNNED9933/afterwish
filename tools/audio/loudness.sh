#!/bin/sh
# Loudness of every piece of recorded music, as the ear weighs it (EBU R128): name, integrated LUFS, loudness range.
# Copy the first number into PIECES[...].lufs (src/music/recorded.js). A piece whose range is over 12 LU swings too far
# between quiet and loud for a game: even it with
#   ffmpeg -i in.mp3 -af "loudnorm=I=-20:LRA=9:TP=-2" -ar 44100 -c:a libmp3lame -b:a 128k out.mp3
for f in assets/music/*.mp3; do
  r=$(ffmpeg -nostats -i "$f" -filter_complex ebur128 -f null - 2>&1 | tail -8 | tr '\n' ' ')
  echo "$(basename "$f" .mp3) $(echo "$r" | grep -o 'I: *-[0-9.]* LUFS' | grep -o '\-[0-9.]*') $(echo "$r" | grep -o 'LRA: *[0-9.]* LU' | grep -o '[0-9.]*' | head -1)"
done
