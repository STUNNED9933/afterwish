import { turntable } from './turntable.js';
import { appearanceOf, changedAppearance, DYES, gearLook, fullLook, PRESETS, startLook, HEADS, HEADS_OPEN, headFor } from '../sim/appearance.js';
import { useCount } from '../sim/consumables.js';

const names = {
  hair: ['Ink', 'Chestnut', 'Copper', 'Honey', 'Silver', 'Violet', 'Lagoon', 'Wine'],
  skin: ['Porcelain', 'Peach', 'Honey', 'Bronze', 'Umber', 'Espresso', 'Snow'],
  eyes: ['Ocean', 'Jade', 'Hazel', 'Amber', 'Iris', 'Steel', 'Ruby', 'Ice', 'Gold'],
  cloth: ['Sapphire', 'Crimson', 'Jade', 'Amethyst', 'Amber', 'Pearl', 'Charcoal'],
};
const labels = { hair: 'Hair', skin: 'Skin', eyes: 'Eyes', cloth: 'Clothing' };
const fields = { height: 'Height', build: 'Build', waist: 'Waist', jaw: 'Jaw width', eyeSize: 'Eye size',
  eyeGap: 'Eye spacing', brow: 'Brow angle', nose: 'Nose profile', mouth: 'Mouth width', ears: 'Ear length' };
const sliders = keys => keys.map(k => `<label class="wd-slider">${fields[k]}<input type="range" min="0" max="100" data-slider="${k}"><output></output></label>`).join('');
const buttons = (key, entries) => entries.map(([value, name]) => `<button type="button" data-part="${key}" data-value="${value}">${name}</button>`).join('');
const dyes = Object.keys(DYES).map(part => `<fieldset><legend>${labels[part]} <span data-name="${part}"></span></legend>
  <div class="wd-row">${DYES[part].slice(1).map((hex, i) => [hex, i]).sort((a, b) => (part === 'skin' ? (b[1] === 6) - (a[1] === 6) : 0)).map(([hex, i]) => `<button type="button" class="wd-swatch" data-part="${part}" data-value="${i+1}" title="${names[part][i]}" aria-label="${labels[part]} · ${names[part][i]}" style="--dye:${hex}"></button>`).join('')}</div></fieldset>`).join('');

// Creation owns the name form until the player returns to class selection.
// Outside creation only the simulation may commit a change and spend a voucher.
export function openWardrobe(stage, cls, player, apply, creation = null) {
  if (document.querySelector('.wardrobe') || (!creation && !useCount(player,'appearanceVoucher'))) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'wardrobe';
  dialog.setAttribute('aria-label','Character appearance');
  const gear = gearLook(player.equipped);
  if (creation && !gear[4]) gear[4] = 32; // the weapon of the path they are making, plain as the first one is
  const initial = creation && !player.appearance ? startLook(cls, creation.path) : fullLook(appearanceOf(player.appearance), cls);
  let choices = { ...initial }, turn = -.12, zoom = 0, naming = false, ready = false;
  // (2.66.0) Ko Ko, 26 Dec 2026: "just like the emotes the poses are quite bad right now": the path's own stance, weapon in hand, to begin with, then the emotes
  const gestures = [['Ready','ready'],['At ease',null],['Wave','posed:wave'],['Bow','posed:bow'],['Proud','posed:proud'],['Laugh','posed:laugh'],['Angry','posed:angry'],['Dance','posed:dance'],['Spin','posed:dance2'],['Clap','posed:clap']];
  let gesture=0;
  dialog.innerHTML = `<div class="wd-view">
    <div class="wd-stage"><div class="ch-fig"></div></div>
    <div class="wd-turn"><button type="button" data-zoom>Zoom to face</button><span class="wd-pose" role="group" aria-label="Pose"><button type="button" data-gesture="-1" aria-label="The pose before">‹</button><b data-pose>Ready</b><button type="button" data-gesture="1" aria-label="The next pose">›</button></span></div>
    <p class="wd-help" role="status">Loading preview…</p>
  </div>
  <div class="wd-panel">
    <header><div><small>${creation && creation.play ? creation.job : creation ? creation.job : 'Appearance Voucher'}</small>
      <h2 id="wardrobe-heading">Appearance</h2></div><button type="button" class="ghost" data-reset>Reset</button></header>
    <nav>${['Presets','Body','Face','Colours'].map((n,i)=>`<button type="button" data-tab="${i}">${n}</button>`).join('')}</nav>
    <div class="wd-content">
      <section><div class="wd-presets">${PRESETS.map(([label],i)=>`<button type="button" data-preset="${i}"><img alt="" draggable="false" src="portraits/avatar-${i}.webp"><span>${label}</span></button>`).join('')}</div>
        <p>Pick a starting look, then adjust the details.</p></section>
      <section hidden><fieldset><legend>Frame</legend><div class="wd-row">${buttons('body',[['f','Feminine'],['m','Masculine']])}</div></fieldset>
        ${sliders(['height','build','waist'])}
        <fieldset><legend>Equipment display</legend><div class="wd-options"><label><input type="checkbox" data-hide="hideHelm"> Hide helm</label><label><input type="checkbox" data-hide="hideArmor"> Hide armour &amp; ring</label></div></fieldset>
      </section>
      <section hidden><fieldset><legend>Head</legend><div class="wd-styles">${HEADS.f.map((_,i)=>`<button type="button" data-part="style" data-value="${i+1}" data-slot="${i+1}"><img alt="" draggable="false" data-head="${i+1}"><span></span></button>`).join('')}</div></fieldset>
        ${sliders(['jaw','eyeSize','eyeGap','brow','nose','mouth','ears'])}</section>
      <section hidden>${dyes}</section>
    </div>
    <footer><p>${creation && creation.play ? 'You can change it again when you sign in and name your hero.' : creation ? 'You can change this later with an Appearance Voucher, free in the Cash Shop.' : 'Confirming a change uses one voucher. Cancelling costs nothing.'}
    ${player.plain || player.outfit==='u' ? ' Turn off Look plain or remove the costume to see changes in game.' : ''}</p>
    <div><button type="button" class="ghost" data-cancel>${creation?'Back to class':'Cancel'}</button>
      <button type="button" class="primary wd-apply" data-apply>${creation && creation.play ? 'Play' : creation?'Continue to name →':'Use 1 voucher'}</button></div></footer>
  </div>`;
  document.body.appendChild(dialog);
  const get = s => dialog.querySelector(s), all = s => dialog.querySelectorAll(s);
  const view = get('.wd-stage'), panel = get('.wd-panel'), form = creation?.form;
  const parent = form?.parentElement;
  if (form) dialog.append(form);
  function preview() {
    if (!stage.ok) return;
    dialog.classList.toggle('close-up',zoom > .5);
    get('[data-zoom]').textContent = zoom > .5 ? 'Full body' : 'Zoom to face';
    stage.show([{ key:'wardrobe', cls, spec:player.spec, appearance:choices, turn, gear, preview:true, zoom, ready:gestures[gesture][1]==='ready', gesture:gestures[gesture][1]==='ready' ? null : gestures[gesture][1] }], () => view, 'wardrobe');
    stage.start();
  }
  function refresh() {
    get('[data-apply]').disabled = !ready || (!creation && !changedAppearance(player.appearance,appearanceOf(choices),cls));
    for (const b of all('[data-preset]')) b.setAttribute('aria-pressed',String(Object.entries(PRESETS[b.dataset.preset][1]).every(([k,v])=>choices[k]===v)));
    for (const b of all('[data-part]')) b.setAttribute('aria-pressed',String(String(choices[b.dataset.part]) === b.dataset.value));
    for (const el of all('[data-head]')) { const n = el.dataset.head, src = `portraits/head-${choices.body}${n}.webp`; if (el.getAttribute('src') !== src) { el.src = src; el.nextElementSibling.textContent = HEADS[choices.body][n-1]; } }
    for (const el of all('[data-slot]')) el.hidden = !HEADS_OPEN[choices.body].includes(Number(el.dataset.slot)); // (2.68.0) the weaker ones are not offered
    for (const el of all('[data-name]')) el.textContent = names[el.dataset.name][choices[el.dataset.name]-1];
    for (const el of all('[data-hide]')) el.checked = !!choices[el.dataset.hide];
    for (const el of all('[data-slider]')) {
      el.value = choices[el.dataset.slider];
      el.nextElementSibling.value = el.value;
    }
    preview();
  }
  function tab(index) {
    all('[data-tab]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    all('.wd-content section').forEach((el,i)=>el.hidden = i!==index);
    get('.wd-content').scrollTop = 0;
    if (index!==3) zoom = index===2 ? 1 : 0;
    preview();
  }
  // Do not spend a rare voucher against a fallback rig or a blank preview.
  const opened = performance.now();
  const waitForModel = setInterval(()=>{
    if (stage.state().sculpted) {
      ready = true;
      clearInterval(waitForModel);
      get('.wd-help').textContent = 'Drag to turn, scroll to zoom';
      refresh();
    } else if (performance.now()-opened > 15000) {
      get('.wd-help').textContent = 'Preview unavailable. Go back and try again.';
    }
  },150);
  function close() {
    clearInterval(waitForModel);
    observer.disconnect();
    stage.stop();
    if (form) { form.classList.add('hidden'); parent.append(form); }
    dialog.close();
    dialog.remove();
    if (stage.canvas.parentElement === view) stage.canvas.remove();
  }
  function back() {
    if (!naming) {
      if (creation) apply(appearanceOf(choices));
      return close();
    }
    naming = false;
    form.classList.add('hidden');
    panel.hidden = false;
    get('[data-apply]').focus();
    preview();
  }
  view.addEventListener('wheel',e=>{ e.preventDefault(); if (naming) return; zoom = Math.max(0,Math.min(1,zoom - Math.sign(e.deltaY)*Math.min(.22,Math.abs(e.deltaY)*.0016))); preview(); },{ passive:false });
  dialog.addEventListener('cancel',e=>{ e.preventDefault(); back(); });
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('cancel' in d || b.matches('.cm-cancel')) return back();
    if ('apply' in d) {
      if (!creation) { close(); apply(appearanceOf(choices)); return; }
      apply(appearanceOf(choices));
      if (creation.play) { close(); creation.play(); return; } // (2.69.0) a visitor: straight into the opening in this look
      naming = true;
      zoom = 0;
      panel.hidden = true;
      form.classList.remove('hidden');
      form.querySelector('input').focus();
      preview();
      return;
    }
    if ('tab' in d) return tab(Number(d.tab));
    if ('reset' in d) choices = { ...initial };
    if ('preset' in d) choices = { ...PRESETS[d.preset][1], hideHelm: choices.hideHelm, hideArmor: choices.hideArmor };
    if (d.part) choices[d.part] = d.part==='body' ? d.value : Number(d.value);
    if (d.part === 'body') choices.style = headFor(choices.body, choices.style);
    if ('gesture' in d) {
      gesture=(gesture+Number(d.gesture)+gestures.length)%gestures.length;
      get('[data-pose]').textContent=gestures[gesture][0];
    }
    if ('zoom' in d) zoom = zoom > .5 ? 0 : 1;
    refresh();
  });
  dialog.addEventListener('input',e=>{
    const { hide,slider } = e.target.dataset;
    if (slider) choices[slider] = Number(e.target.value);
    else if (hide) choices[hide] = e.target.checked;
    else return;
    refresh();
  });
  turntable(view,turn,value=>{ turn=value; preview(); }); if (typeof window !== 'undefined' && window.__noWarm) window.__wdTurn = (t,z) => { turn=t; zoom=z; preview(); }; // (tools: pictures from every side)
  const observer = new ResizeObserver(preview);
  observer.observe(view);
  if (stage.ok) view.appendChild(stage.canvas);
  else view.textContent = 'The 3D preview needs WebGL 2.';
  dialog.showModal();
  tab(0);
  refresh();
  return close;
}
