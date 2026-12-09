#!/bin/sh
# (1.64.1) Rebuilds the nature kit (assets/models/nature_kit.glb, assets/nature/*.webp) from its source. CC0: ASSETS.md.
#   PACK: the unpacked glTF folder of Quaternius's Stylized Nature MegaKit (Standard)
#         https://opengameart.org/sites/default/files/stylized_nature_megakitstandard.zip
#   GT:   a folder with @gltf-transform/{core,extensions,functions} and meshoptimizer installed (the kit script runs there)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
cp "$HERE/nature-kit.mjs" "$GT/nature-kit.mjs"
(cd "$GT" && node nature-kit.mjs "$PACK" "$ROOT/assets/models/nature_kit.glb" CommonTree_1,CommonTree_2,CommonTree_3,CommonTree_4,CommonTree_5,Pine_1,Pine_2,Pine_3,Pine_4,Pine_5,TwistedTree_1,TwistedTree_2,TwistedTree_3,TwistedTree_4,TwistedTree_5,DeadTree_1,DeadTree_2,DeadTree_3,DeadTree_4,DeadTree_5,Rock_Medium_1,Rock_Medium_2,Rock_Medium_3,Bush_Common,Bush_Common_Flowers,Fern_1,Flower_3_Group,Flower_4_Group,Plant_1,Plant_7,Mushroom_Common,Mushroom_Laetiporus,Grass_Common_Tall,Clover_1,Clover_2)
python3 -I "$HERE/nature-textures.py" "$PACK" "$ROOT/assets/nature"
