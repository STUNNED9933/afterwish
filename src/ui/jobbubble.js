// (2.112.0) A thought over your hero's head when there is a job to take, or a new skill to choose. Ko Ko, 31 December 2026: "when job advancements are ready, maple usually has a reminder (a thought bubble that appears in their case) that
// reminds them to job advance". It is the hero thinking it, it says who to see, and a click goes there. It comes when nothing is near, stays a while, and comes back until it is done.
import { QUESTS, NPCS } from '../sim/story.js';
import { jobQuest } from './guide.js';
const SHOW = 11, REST = 30;
const JOB = (q) => (q.first ? '1st Job' : q.second ? '2nd Job' : q.third ? '3rd Job' : q.goal && q.goal.job ? '1st Job' : q.goal && q.goal.spec ? '2nd Job' : 'next Job');
/** Pure: what the hero has on their mind: { key, text, quest } or { key, text, skills }; null for nothing. */
export function onMind(world) {
  const p = world && world.player; if (!p || p.dead || world.mode !== 'explore' || world.trial || world.practice || world.realm && world.realm.quiet) return null;
  const J = jobQuest(world);
  if (J && (!J.have || J.ready)) { const q = QUESTS[J.id], who = NPCS[world.questTaker ? world.questTaker(q.giver) : q.giver] || NPCS[`m_${world.cls}`], m = NPCS[`m_${world.cls}`], name = q.goal && (q.goal.job || q.goal.spec) && m ? m.name : who ? who.name : 'my master'; return { key: J.id + (J.ready ? '!' : ''), quest: J.id, text: J.ready ? `I did it! Back to <b>${name}</b> for my <b>${JOB(q)}</b>.` : `I'm ready for my <b>${JOB(q)}</b>! I should see <b>${name}</b>.` }; }
  const n = world.newSkillsWaiting ? world.newSkillsWaiting() : 0; if (n) return { key: `skill${p.level}:${n}`, skills: n, text: n > 1 ? `I can learn <b>${n} new skills</b>. Which ones?` : 'I can learn <b>a new skill</b>. Which one?' };
  return null;
}
const BULB = '<svg viewBox="0 0 32 32" aria-hidden="true"><g class="jb-rays" stroke="#e8a21c" stroke-width="2.2" stroke-linecap="round"><path d="M16 1.500v3M5.500 5.500l2.200 2.200M26.500 5.500l-2.200 2.200M1.500 15h3M27.500 15h3"/></g><path d="M16 7a8 8 0 0 0-4.600 14.500c.9.7 1.400 1.600 1.400 2.500h6.400c0-.9.500-1.800 1.400-2.500A8 8 0 0 0 16 7z" fill="#ffd34d" stroke="#8a5a10" stroke-width="1.600"/><path d="M13 26.500h6M13.800 29h4.400" stroke="#6a5a4a" stroke-width="2" stroke-linecap="round"/></svg>';
export function makeJobBubble({ where, go, sound, free }) {
  const el = document.createElement('button'); el.type = 'button'; el.id = 'job-bubble'; el.className = 'hidden'; el.innerHTML = `<i class="jb-bulb">${BULB}</i><span></span><i class="jb-dot a"></i><i class="jb-dot b"></i>`; document.body.appendChild(el);
  let mind = null, t = 0, look = 0, on = false, seen = ''; el.addEventListener('click', () => { const M = mind; hide(); t = -REST; if (M) go(M); });
  const hide = () => { if (on) { on = false; el.classList.add('hidden'); } };
  return {
    get shown() { return on ? mind : null; },
    tick(world, dt) {
      if ((look -= dt) <= 0) { look = 0.5; mind = free(world) ? onMind(world) : null; if (mind && mind.key !== seen) { seen = mind.key; t = 0; el.querySelector('span').innerHTML = mind.text; el.classList.toggle('skill', !!mind.skills); } }
      if (!mind) { hide(); return; } t += dt; const want = t >= 0 && t < SHOW; if (t > SHOW) t = -REST; if (!want) { hide(); return; }
      if (!on) { on = true; el.classList.remove('hidden'); sound(); } const p = where(world); if (p) el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    },
  };
}
