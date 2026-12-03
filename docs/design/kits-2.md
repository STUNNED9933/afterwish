# Kits 2.0: forms, new subclass kits, real effects, painted icons (1.14)

Asked for on 3 Dec 2026 (Ko Ko, overnight brief). The base kit stays; each subclass adds flavour on top, and
several gain a **form**: a bossing mode with a whole new Q W E R for a while. This doc is the plan the code
follows; numbers live in the code.

## Forms (sim/forms.js)
- `p.form = { id, t, dur }`. While it lasts `FORMS[id].kit` lays over Q W E R (D and F, the borrowed skills,
  stay: a Shadowdancer's borrowed shade keeps copying, form skills included).
- Entering keeps the base cooldowns aside and starts the form's skills ready; leaving gives them back (minus
  the time that passed). A form ends on its timer, on death, on a map change, or by its own last skill.
- The renderer swaps the hero's look (`<hero>_<form>` model) with a transform burst; the HUD shows the form's
  timer and its icons.

## Archer: Sharpshooter
- Deadeye is now a **dragon of light** that flies to the target (a real animated body, not a bar). Shorter
  cooldown, lighter hit. Each Deadeye hit leaves a **Wyrmmark** on what it hits (2 after Steady Breath).
- 3 Wyrmmarks on one enemy: **Dragonsight** form (12 s):
  - Q Wyrmfang: one heavy arrow at one enemy, no ricochet.
  - W Steady Breath (as before).
  - E Wyrmstep: a blink.
  - R Dragonfire: hold to pour a stream of small dragons at the cursor (continuous damage), let go to stop.

## Warrior: Berserker
- Q Bloodletter (in place of Cleave): a red cleave that **feeds Whirlwind**: during a spin it adds time and
  makes the spin hit harder and throw crescents; outside one it primes the next spin. W does the work, two
  presses per spin, no mashing.
- R Crimson Oath: a roar with its own animation, a painted demon above the head that fades, a red aura.
- Crescents are real blades of red light with trails.

## Mage (base): faster bolts, bigger areas (W most of all). The subclasses replace the kit almost whole:
### Pyromancer
- Q Searing Chain: auto-aimed; leaps between burning enemies, hotter for each burn.
- W Line of Fire: hold W and draw on the ground with the mouse; let go and the line burns.
- E Flamestep: a blink that leaves a line of fire behind.
- R Phoenix: **Phoenix form** (12 s): Q Sunfeathers (a fan of burning feathers), W Skyfall Dive (dive and
  explode), E Wingbeat (a wave of flame that pushes back), R Rebirth Nova (ends the form: every burn bursts).
### Frostbinder
- Q Frost Lance (a fast piercing lance), W Frozen Orb (bigger), E Rimestep (a blink leaving an ice double that
  bursts), R Winter's Edge: **Frostblade form** (15 s), a sword-dancer of ice:
  - basic attacks are sword slashes; every slash turns enemy shots it touches back.
  - Q Rime Slash: a three-step string of slashes. W Snowfall Waltz: a spinning dash through foes.
  - E Moonlit Riposte: a counter stance; a blow or shot that meets it is answered by a freezing slash.
  - R Absolute Zero: a great crescent of ice that Shatters everything with Hoarfrost (ends the form).

## Rogue
### Assassin
- Resets stay. R Requiem: mark the enemy, vanish (untargetable), strike it 5 times, each heavy, from all
  sides (ends early if it dies). Then **Reaper form** (12 s), a scythe with long reach:
  - Q Reaping Arc (wide, long), W Scythe Throw (out and back), E Death's Stride (an untargetable dash),
    R Final Harvest (a huge sweep that hits harder the more each foe is hurt; ends the form).
### Shadowdancer (fewer buttons)
- Q Starglass Kunai. W Cast Shadow: throw your shadow as far as a dash; W again swaps places. Shadows copy
  your kunai and attacks. E Nightstep: a plain dash.
- R Night's Verdict: blink to the target, hide in the shadow (untargetable), and throw kunai at it on their
  own, every shadow too, until the Shadowmark on it bursts (for a share of what it took meanwhile). You deal
  more while hidden.

## Effects
`render/vfx.js`: soft particles (glow, spark, smoke, flame, snow, feather), sweeping slash arcs with a
gradient, ribbon trails, beams, decals, and creatures made of light (dragon, phoenix, demon). Every skill
of every class draws with these instead of flat rectangles and rings.

## Icons
Painted icons for every skill (Tripo image API, `tools/art/icons.json`), shown on the bar, in tooltips,
augments and the talent screen; the line glyphs stay as the fallback.

## Balance
Every class, Lv30 Eternal endgame: close to the same boss damage (raise the low ones). Bosses before the
Nightmare tier get tougher so the new kits do not trivialise them; boss attacks get real effects and clearer
warnings.
