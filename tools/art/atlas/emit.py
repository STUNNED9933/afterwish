import json,os
w=json.load(open('/tmp/work/atlas/world_at.json')); D={'greenwood':3.6,'stormspire':3.2}
W={k:[v[0],round(v[1]+D.get(k,3.4),1)] for k,v in w.items()}
A={}
for r,o in json.load(open('/tmp/work/atlas/regions.json')).items():
    f=f'/tmp/work/atlas/at_{r}.json'
    if os.path.exists(f): A[r]={k:[v[0],round(v[1]+(4.6 if o['maps'][k]['kind']=='town' else 2.2),1)] for k,v in json.load(open(f)).items()}
B={'deep':[17.5,52.6],'caelum':[76,15.6],'lacuna':[47,11.6]}
q=lambda d:'{ '+', '.join(f'{k}: [{v[0]}, {v[1]}]' for k,v in d.items())+' }'
open('/home/claude/m25/src/ui/atlasat.js','w').write('''// (2.51.0) Where each place stands on the painted maps (art/atlas/*.webp), on a page of 100 by 62: written by tools/art/atlas/emit.py from the pictures themselves, whose hills
// lift a town above the spot its coordinates name. The world's own places are in sim/regions.js; a portal never depends on these.
/** (2.51.0) The worlds the map can show, each a picture of its own. A new continent, planet or dimension is one more line here, its picture (art/atlas/<pic>.webp) and
 * `page: '<id>'` on its regions (sim/regions.js); a second page brings the tabs by itself. Votum's picture is never made fuller for it. */
export const ATLAS_PAGES = {
  votum: { name: 'Votum', sub: 'The mountain road from Haven up to where the star fell, and the Far Lands round it', pic: 'world', beyond: true },
};
export const WORLD_AT = '''+q(W)+''';
export const WORLD_BEYOND = '''+q(B)+''';
export const ATLAS_AT = {
'''+''.join(f'  {r}: {q(d)},\n' for r,d in A.items())+'};\n')
