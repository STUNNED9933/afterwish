// Same turn rate on both screens. Limit the travel needed on a narrow phone.
export function turntable(el, initial, change) {
  let angle = initial, drag;
  el.tabIndex = 0;
  el.setAttribute('role','slider');
  el.setAttribute('aria-label','Rotate character');
  el.setAttribute('aria-valuemin','0');
  el.setAttribute('aria-valuemax','359');
  function update(next, notify=true) {
    angle = next;
    const degrees = (Math.round((angle-initial)*180/Math.PI)%360+360)%360;
    el.setAttribute('aria-valuenow', degrees);
    el.setAttribute('aria-valuetext', degrees+' degrees');
    if (notify) change(angle);
  }
  el.addEventListener('pointerdown', e=>{
    if (drag || !e.isPrimary || e.button!==0) return;
    e.preventDefault();
    // (2.28.0) Ko Ko: "a weird bug of showing a square border when trying to rotate the character sometimes". Taking
    // focus here drew the keyboard's focus ring whenever the last thing done had been a key press (choosing a hero with
    // the arrows, say). The ring is for the keyboard only: a drag marks the stage, and leaving it unmarks it.
    // (2.30.2) Not a key press any more: Ko Ko, "pressing m makes this weird square pop up". Any key brought the ring
    // back. It shows now only for someone who came to the stage with the keyboard (Tab).
    el.classList.add('by-pointer');
    el.focus({preventScroll:true});
    el.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, x:e.clientX, angle, scale:Math.PI/Math.min(225,el.clientWidth*.56) };
  });
  el.addEventListener('blur', ()=>el.classList.remove('by-pointer'));
  el.addEventListener('pointermove', e=>{
    if (drag?.id===e.pointerId) update(drag.angle+(e.clientX-drag.x)*drag.scale);
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    el.addEventListener(type,e=>{ if (drag?.id===e.pointerId) drag=null; });
  }
  el.addEventListener('keydown',e=>{
    const step = Math.PI/8;
    if (e.key==='ArrowLeft' || e.key==='ArrowDown') update(angle-step);
    else if (e.key==='ArrowRight' || e.key==='ArrowUp') update(angle+step);
    else if (e.key==='Home') update(initial);
    else if (e.key==='End') update(initial+359*Math.PI/180);
    else return;
    e.stopPropagation();
    e.preventDefault();
  });
  update(initial,false);
  return () => update(initial,false);
}
