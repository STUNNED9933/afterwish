// (2.18.0) What may be said, and what a hero may be called. Ko Ko, 22 December 2026: "can you fix all the publishing
// issues for me automatically?" Open to everyone, the chat needs a filter before it needs a moderator: one person's
// line goes to every screen on the server. Pure text rules, shared by the server (which is the one that decides) and the
// creation page (which says no before the server has to).
//
//   maskText(text)   a line of chat with listed words starred out and links removed: { text, hits, link }
//   nameOk(name)     may a hero carry this name?
//
// The lists are kept in rot13 so the source does not read as what it filters. Two kinds: SEVERE roots (slurs, threats)
// are caught anywhere inside a word; EXACT ones (everyday swearing, sexual words) only as a whole word, so "Scunthorpe",
// "assassin", "cockatrice" and "Dickens" pass. Letters dressed as digits or symbols, stretched letters ("fuuuck") and
// letters spelled apart ("f u c k", "f.u.c.k") are read as the word they are.
const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const SEVERE = ["avttre", "avttn", "snttbg", "sntbg", "ergneq", "xvxr", "fcvp", "puvax", "genaal", "pbba", "tbbx", "cnxv", "jrgonpx", "qlxr", "encvfg", "encr", "crqb", "cnrqb", "anmv", "uvgyre", "xlf", "xvyylbhefrys"].map(rot);
const EXACT = new Set(["shpx", "shpxre", "shpxvat", "shx", "spx", "fuvg", "fuvggl", "ovgpu", "phag", "pbpx", "qvpx", "chffl", "nffubyr", "onfgneq", "juber", "fyhg", "jnax", "jnaxre", "gjng", "cbea", "phz", "wvmm", "qvyqb", "cravf", "intvan", "nany", "gvgf", "obbof", "snt", "zbgureshpxre", "ohyyfuvg", "qvpxurnq", "ahqr", "ahqrf", "frk", "frkl", "ubeal", "uragnv"].map(rot));
// a severe root that is also inside ordinary words: only as a whole word (rot13 too)
const SEVERE_WHOLE = new Set(["encr", "pbba", "fcvp", "cnxv", "xlf", "qlxr", "anmv", "xvxr", "tbbx", "crqb", "cnrqb", "puvax", "encvfg"].map(rot));
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't' };
const squeeze = (s) => s.replace(/(.)\1+/g, '$1');
const SEVERE_SQ = SEVERE.map(squeeze), EXACT_SQ = new Set([...EXACT].map(squeeze)), WHOLE_SQ = new Set([...SEVERE_WHOLE].map(squeeze));
/** A word as it is meant: lower case, digits and symbols read as the letters they stand for, nothing but letters. */
export const plain = (w) => String(w || '').toLowerCase().replace(/[013457@$!|+8]/g, (c) => LEET[c] || c).replace(/[^a-z]/g, '');
/** Is this one word (already `plain`) a listed one? */
function listed(p) {
  if (!p) return false;
  const q = squeeze(p);
  if (EXACT.has(p) || EXACT_SQ.has(q) || SEVERE_WHOLE.has(p) || WHOLE_SQ.has(q)) return true;
  for (let i = 0; i < SEVERE.length; i++) { if (SEVERE_WHOLE.has(SEVERE[i])) continue; if (p.includes(SEVERE[i]) || q.includes(SEVERE_SQ[i])) return true; }
  return false;
}
const LINK = /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|net|org|gg|io|ru|xyz|tv|me|ly|co|app|link|shop)\b\S*/gi;

/** A line of chat as it may be shown: listed words starred, links taken out. */
export function maskText(text) {
  let hits = 0, link = false;
  let t = String(text || '').replace(LINK, () => { link = true; return '[link]'; });
  const parts = t.split(/(\s+)/);
  // letters spelled apart: a run of one-letter words read as one
  for (let i = 0; i < parts.length; i++) {
    if (!/^\S$/.test(parts[i])) continue;
    let j = i, run = '';
    while (j < parts.length && (/^\S$/.test(parts[j]) || (/^\s+$/.test(parts[j]) && j + 1 < parts.length && /^\S$/.test(parts[j + 1])))) { if (/^\S$/.test(parts[j])) run += parts[j]; j++; }
    if (run.length >= 3 && listed(plain(run))) { for (let k = i; k < j; k++) if (/^\S$/.test(parts[k])) parts[k] = '*'; hits++; }
    i = Math.max(i, j - 1);
  }
  for (let i = 0; i < parts.length; i++) {
    const w = parts[i];
    if (!w || /^\s+$/.test(w) || w === '[link]') continue;
    const core = w.replace(/^[^A-Za-z0-9@$]+|[^A-Za-z0-9$]+$/g, ''); // (marks at its ends are not letters: "word!!!")
    if (listed(plain(core))) { parts[i] = '*'.repeat(Math.min(12, Math.max(3, w.length))); hits++; }
  }
  return { text: parts.join(''), hits, link };
}

/** May a hero (or an account) carry this name? Stricter than chat: a listed word anywhere in it, spaces or not. */
export function nameOk(name) {
  const p = plain(name), q = squeeze(p);
  if (!p) return true;
  if (String(name).split(/[^A-Za-z0-9@$!|+]+/).some((w) => listed(plain(w)))) return false;
  for (const w of EXACT) if (w.length >= 4 && (p.includes(w) || q.includes(squeeze(w))) && !NAME_FINE.some((f) => p.includes(f))) return false;
  for (let i = 0; i < SEVERE.length; i++) if (SEVERE[i].length >= 5 && (p.includes(SEVERE[i]) || q.includes(SEVERE_SQ[i]))) return false;
  return true;
}
// ordinary names and words that hold a listed word inside them
const NAME_FINE = ['assassin', 'cockatrice', 'cockatoo', 'peacock', 'hancock', 'dickens', 'dickson', 'scunthorpe', 'essex', 'sussex', 'middlesex', 'titan', 'analyst', 'canal', 'banal', 'cumulus', 'document', 'cucumber', 'shitake', 'shiitake'];
