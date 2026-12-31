# Every path filmed for the class page (2.112.2): Q, Q, Q, a follow-up while it is lit, the R key, the 3rd Job skill. bash tools/art/clips/all.sh "leymage samurai" (about four minutes each; do not build while it runs)
cd "$(dirname "$0")/../../.."
one() { # spec cls dx cues hunger
 DIST=dist W=960 H=540 timeout 1500 node tools/art/clips/shoot.mjs "{\"out\":\"/tmp/cl_$1\",\"cls\":\"$2\",\"spec\":\"$1\",\"map\":\"greenwood\",\"level\":200,\"types\":[\"grunt\"],\"n\":14,\"r0\":3,\"r1\":6,\"dx\":$3,\"z0\":0.6,\"z1\":0.6,\"secs\":6,\"every\":1,\"hungerAt\":${5:-2},\"cues\":$4}" 2>&1 | tail -2
 ffmpeg -v error -y -framerate 30 -i /tmp/cl_$1/%04d.jpg -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart /tmp/clip_$1.mp4 && rm -r /tmp/cl_$1; echo "$1 done $(date +%H:%M)"; }
M='[[0.3,{"cast":"q","x":5,"z":0}],[0.75,{"cast":"q","x":5,"z":1}],[1.2,{"cast":"q","x":5,"z":-1}],[2.0,{"cast":"z","x":5,"z":0}],[3.3,{"cast":"x","x":5,"z":0}],[4.0,{"cast":"x","x":5,"z":0}],[4.7,{"cast":"b3","x":5,"z":0}]]'
B='[[0.3,{"cast":"q","x":5,"z":0}],[0.75,{"cast":"q","x":5,"z":1}],[1.2,{"cast":"q","x":5,"z":-1}],[1.8,{"cast":"w","x":4,"z":0}],[2.4,{"cast":"z","x":5,"z":0}],[3.5,{"cast":"x","x":5,"z":0}],[4.6,{"cast":"b3","x":5,"z":0}]]'
A=$(echo "$M" | sed 's/"x":5/"x":7/g')
for s in $1; do case $s in
 berserker) one $s warrior 3 "$B";; bulwark|samurai) one $s warrior 3 "$M";; sharpshooter) one $s archer 6 "$A" 0.35;; windrunner|grovekeeper) one $s archer 6 "$A";;
 assassin|shadowdancer|corsair) one $s rogue 3 "$M";; pyromancer|frostbinder|leymage) one $s mage 5 "$A";; *) one $s mender 4 "$M";; esac; done; echo ALLCLIPS
