// (2.51.0) Where each place stands on the painted maps (art/atlas/*.webp), on a page of 100 by 62: written by tools/art/atlas/emit.py from the pictures themselves, whose hills
// lift a town above the spot its coordinates name. The world's own places are in sim/regions.js; a portal never depends on these.
/** (2.51.0) The worlds the map can show, each a picture of its own. A new continent, planet or dimension is one more line here, its picture (art/atlas/<pic>.webp) and
 * `page: '<id>'` on its regions (sim/regions.js); a second page brings the tabs by itself. Votum's picture is never made fuller for it. */
export const ATLAS_PAGES = {
  votum: { name: 'Votum', sub: 'The mountain road from Haven up to where the star fell, and the Far Lands round it', pic: 'world', beyond: true },
};
export const WORLD_AT = { greenwood: [23, 47.2], marches: [36, 39.9], frostfall: [46, 28.6], sunscar: [59, 38.0], gloomcap: [71, 48.0], stormspire: [75, 29.3], starfall: [60, 16.7], saltmere: [9, 36.0], amberwood: [17, 20.9], veilmoor: [40, 54.5], ironroot: [89, 40.9], mirrorlake: [33, 14.1], gildedruin: [83, 54.6], highcloud: [90, 18.6], bonefields: [59, 55.2] };
export const WORLD_BEYOND = { deep: [17.5, 52.6], caelum: [75.6, 5.2], lacuna: [47, 11.6] };
export const ATLAS_AT = {
  greenwood: { town: [18, 46.0], greenwood: [40, 37.5], oldgrowth: [38, 13.4], thistledown: [58, 51.6], fen: [76, 31.5] },
  marches: { ridge: [24, 43.4], charwick: [35, 27.0], cinderhollow: [44, 53.5], keep: [62, 35.5], wardengate: [62, 14.5], smoulder: [84, 23.6] },
  frostfall: { frost: [46, 35.6], hearthstead: [34, 17.9], tarn: [26, 52.1], longnight: [70, 15.6] },
  sunscar: { dunes: [38, 37.6], saltgate: [44, 17.9], glassflats: [22, 15.9], singingsands: [58, 57.5], asterfell: [68, 23.5], frozencourt: [86, 13.5] },
  gloomcap: { hollow: [44, 37.5], lanternrest: [34, 23.9], sickroom: [49, 13.6], sporefall: [24, 53.4], motherbed: [72, 17.5] },
  stormspire: { spire: [40, 39.5], windbreak: [12, 38.1], thunderhead: [22, 16.1], drownedstair: [62, 56.1], wilds: [76, 21.6] },
  starfall: { maw: [22, 41.4], lastlight: [35, 21.8], glassfields: [44, 55.6], sanctum: [60, 31.6], cradle: [60, 11.6], starwell: [84, 32.2] },
  saltmere: { brinemark: [16, 38.0], tidewrack: [36, 47.5], shallows: [52, 25.4], gullcry: [68, 45.7], lampisle: [84, 29.1], lamproom: [92, 12.7], lowstars: [84, 52] },
  amberwood: { sapwell: [16, 38.1], copperleaf: [36, 47.5], resinfalls: [52, 25.6], heldbreath: [68, 45.5], heartwood: [84, 29.7], firstring: [92, 13.6], nightorchard: [70, 14] },
  veilmoor: { bellhollow: [16, 37.9], greyfen: [36, 47.6], standingstones: [52, 25.7], whisperbog: [68, 45.5], barrow: [84, 29.6], barrowheart: [92, 13.6], lanternmire: [84, 50] },
  ironroot: { lampshaft: [16, 38.1], slagterrace: [36, 47.9], railtunnels: [52, 26.0], glittervein: [68, 46.0], oldstar: [84, 30.1], starbed: [92, 14.0], starseam: [70, 14] },
  mirrorlake: { stiltwater: [16, 37.9], glassreed: [36, 47.5], stillwater: [52, 26.2], heronisle: [68, 45.5], underlake: [84, 30.2], deepmirror: [92, 13.4], secondsky: [60, 55] },
  gildedruin: { tarnish: [16, 37.8], goldshallows: [36, 47.5], floodedvaults: [52, 25.5], hallofcoins: [68, 45.7], drownedthrone: [84, 29.6], goldenhour: [92, 13.5], sunkendome: [52, 53] },
  highcloud: { mistcup: [16, 38.1], lowerterraces: [36, 47.7], thousandsteps: [52, 25.7], kitewind: [68, 45.7], cloudgate: [84, 29.7], laststep: [92, 13.7], nightterrace: [86, 50] },
  bonefields: { ribcamp: [16, 37.8], grasssea: [36, 47.4], spineridge: [52, 25.4], skullhollow: [68, 45.6], marrowpits: [84, 29.4], hungerdeep: [92, 13.5], longspine: [70, 13] },
  deep: { deep6: [14, 17.7], deep7: [41, 6.3], deep8: [82, 17.0], deep9: [77, 48.4], deep10: [42, 31.1] },
  caelum: { skyroad: [14, 49.3], answers: [37, 35.2], wants: [62, 23.3], zenith: [86, 14.1], shutdoor: [33, 53], lastquestion: [59, 43], fullhands: [84, 31], lastword: [63, 7] },
  lacuna: { sunmere: [38, 42.0], glade: [23, 29.6], tear: [8, 21.5], palekeep: [26, 13.6], throne: [45, 13.5], seam: [62, 16.9], lastmoment: [78, 11.9], holding: [93, 15.9], loosening: [76, 28.9], brightwater: [22, 48.4], archive: [7, 58.2], cairnfold: [51, 54.7], ashden: [70, 57.5], watchtower: [57, 38.6], ashcourt: [76, 44.5], brokencircle: [92, 50.5] },
};
