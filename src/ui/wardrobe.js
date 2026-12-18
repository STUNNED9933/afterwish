import { appearanceOf, changedAppearance, DYES, gearLook } from '../sim/appearance.js';
import { outfitShown } from '../sim/cosmetics.js';

const names = {
  hair: ['Original', 'Ink', 'Chestnut', 'Copper', 'Honey', 'Silver', 'Violet', 'Lagoon'],
  skin: ['Original', 'Porcelain', 'Peach', 'Honey', 'Bronze', 'Umber', 'Espresso'],
  cloth: ['Original', 'Sapphire', 'Crimson', 'Jade', 'Amethyst', 'Amber', 'Pearl', 'Charcoal'],
};
const labels = { hair: 'Hair', skin: 'Skin', cloth: 'Clothing' };
const bodyNames = [['', 'Class'], ['m', 'Man'], ['f', 'Woman']];

// Both entry points share the character stage. Until Apply, edits only touch
// this disposable preview, including when another player is standing nearby.
export function openWardrobe(stage, cls, player, apply, creating = false, onCancel = null) {
  if (document.querySelector('.wardrobe') || (!creating && !player.use?.some(s => s.id === 'appearanceVoucher' && s.n > 0))) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'wardrobe';
  dialog.setAttribute('aria-labelledby', 'wardrobe-heading');
  const outfit = outfitShown(player);
  const gear = gearLook(player.equipped);
  let choices = { ...appearanceOf(player.appearance) }, turn = -.18;
  const dyes = Object.keys(DYES).map(part => `<fieldset><legend>${labels[part]} <span data-name="${part}"></span></legend>
    <div class="wd-row">${DYES[part].map((hex, i) => `<button type="button" class="wd-swatch" data-part="${part}" data-value="${i}" title="${names[part][i]}" aria-label="${labels[part]} · ${names[part][i]}" style="--dye:${hex || 'transparent'}">${i ? '' : '↺'}</button>`).join('')}</div></fieldset>`).join('');
  dialog.innerHTML = `<div class="wd-view">
    <div class="wd-stage"><div class="ch-fig"></div></div>
    <div class="wd-turn"><button type="button" data-turn="-1" aria-label="Rotate left">↶</button><span>Drag to turn</span><button type="button" data-turn="1" aria-label="Rotate right">↷</button></div>
    </div>
    <div class="wd-panel">
      <header><h2 id="wardrobe-heading">Appearance</h2><button type="button" class="ghost" data-reset>Reset</button></header>
      <p>${creating ? 'Choose freely now. Later changes require a rare Appearance Voucher.' : 'Confirming a change uses one Appearance Voucher. Cancelling costs nothing.'}</p>
      <fieldset><legend>Body</legend><div class="wd-row">${bodyNames.map(([value, name]) => `<button type="button" data-part="body" data-value="${value}">${name}</button>`).join('')}</div></fieldset>
      <p data-body-hint></p>
      ${dyes}
      <div class="wd-options"><label><input type="checkbox" data-hide="hideHelm"> Hide helm</label><label><input type="checkbox" data-hide="hideArmor"> Hide armour &amp; ring</label></div>
      <p>Dyes can tint built-in headwear. Hiding gear keeps your base outfit.</p>
      ${player.plain ? '<p>Look plain is on. Turn it off in Cosmetics to show your choices.</p>' : ''}
      <footer><button type="button" class="ghost" data-cancel>Cancel</button><button type="button" class="primary" data-apply>${creating ? 'Apply' : 'Use 1 voucher'}</button></footer>
    </div>`;
  document.body.appendChild(dialog);
  const view = dialog.querySelector('.wd-stage');
  function preview() {
    if (!dialog.open) return;
    if (!stage.ok) { view.textContent = '3D preview unavailable'; return; }
    stage.show([{ key: 'wardrobe', cls, spec: player.spec, outfit, appearance: choices, turn, gear, preview: true }], () => view, 'wardrobe');
    stage.start();
  }
  function updateApply() {
    dialog.querySelector('[data-apply]').disabled = !creating && !changedAppearance(player.appearance, appearanceOf(choices));
  }
  function refresh() {
    updateApply();
    for (const b of dialog.querySelectorAll('[data-part]')) {
      const key = b.dataset.part;
      const selected = choices[key] || (key === 'body' ? '' : 0);
      b.setAttribute('aria-pressed', String(selected) === b.dataset.value);
    }
    for (const el of dialog.querySelectorAll('[data-name]')) {
      const key = el.dataset.name;
      el.textContent = names[key][choices[key] || 0];
    }
    for (const el of dialog.querySelectorAll('[data-hide]')) el.checked = !!choices[el.dataset.hide];
    dialog.querySelector('[data-body-hint]').textContent = outfit ? 'Your earned outfit covers the body. Wear Original in Cosmetics to see the change.'
      : choices.body ? 'Keep this body after job advancement.' : 'Your look follows your class and changes at job advancement.';
    preview();
  }
  function close() {
    observer.disconnect();
    stage.stop();
    dialog.close();
    dialog.remove();
    if (stage.canvas.parentElement === view) stage.canvas.remove();
  }
  function cancel() { close(); onCancel?.(); }
  dialog.addEventListener('cancel', e => { e.preventDefault(); cancel(); });
  dialog.addEventListener('keydown', e => e.stopPropagation());
  dialog.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('cancel' in d) return cancel();
    if ('apply' in d) { close(); apply(appearanceOf(choices)); return; }
    if ('reset' in d) choices = {};
    if (d.part) choices[d.part] = d.part === 'body' ? d.value : Number(d.value);
    if (d.turn) turn += Number(d.turn) * Math.PI / 4;
    refresh();
  });
  dialog.addEventListener('change', e => {
    if (!e.target.dataset.hide) return;
    choices[e.target.dataset.hide] = e.target.checked;
    updateApply();
    preview();
  });
  let start;
  view.onpointerdown = e => { view.setPointerCapture(e.pointerId); start = e.clientX; };
  view.onpointermove = e => {
    if (!view.hasPointerCapture(e.pointerId)) return;
    turn += (e.clientX - start) * .015;
    start = e.clientX;
    preview();
  };
  const observer = new ResizeObserver(preview);
  observer.observe(view);
  if (stage.ok) view.appendChild(stage.canvas);
  dialog.showModal();
  refresh();
  return close;
}
