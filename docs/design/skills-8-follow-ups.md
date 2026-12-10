# Follow-ups, and a chain reaction on every skill (1.72, 10 December 2026)

Ko Ko, 10 December 2026, 11:16: "I still want more combination (or chain) skills in this game. Every skill in each
subclass should feel well inter-twined and important with unique twists."

Two layers, so that no skill of a subclass stands alone:

1. **Chain reactions on every skill that strikes** (sim/chains.js, since 1.55). A kit's primer (Gashed, Taunted,
   Open Wounds, the circling wyrm, Windswept, Thorned, Exposed, Bladed, Rigged, Burning, Hoarfrost, the Ley Mark) was
   set off by three to six of its skills. Now every skill that strikes sets off one of its own: 41 new reactions.
   They answer **what you strike**. The only skills left without one strike nothing (Steady Breath, Loaded Dice,
   Spirit Song, Cast Shadow, Slipstream, Double or Nothing, Brace) or prime by themselves (Death Lotus Exposes what
   it strikes; Barrage's arrows count as basic attacks).
2. **Follow-ups (new, sim/follows.js).** Each skill has a twist of its own when it comes within 3 seconds of one
   other skill of its kit. They answer **what you pressed before**. In each kit the pairs run as one loop through
   every skill (the dash into the quick skill, on round the kit, the ultimate back into the dash), so every skill sets
   one up and pays one off: 119 follow-ups (the Windrunner's R is a passive). The skill whose follow-up is open is lit
   on the bar in blue; its name rises over you in blue as it goes off; the tooltip says which skill it follows and
   which follow-up it opens.

What a twist may do: hit harder or surely crit; stun, slow, pull or push what it strikes; lay the kit's own primer
(so the next skill reacts); burst round the first enemy, leap to the nearest others, or strike again a beat later;
give cooldowns back (its own, another's, or all of them); mend.

## Balance (test/bench-dps.mjs, JOB=1 AVG=1, five fights each, one boss)

The two kits far above the rest (the Berserker and the Shadowdancer) were given no damage in their twists, only
control and tempo. The ones below the middle were given the most. Before → after:

| Subclass | Before | After |
|---|---|---|
| Grovekeeper | 6.03M | 7.70M (+28%) |
| Corsair | 5.76M | 6.81M (+18%) |
| Bulwark | 7.68M | 8.18M (+7%) |
| Samurai | 8.54M | 8.90M (+4%) |
| Berserker | 20.36M | 21.03M (+3%) |
| Windrunner | 7.60M | 7.79M (+3%) |
| Pyromancer | 6.63M | 6.76M (+2%) |
| Frostbinder | 6.10M | 6.20M (+2%) |
| Shadowdancer | 78.02M | 78.99M (+1%) |
| Sharpshooter | 6.65M | 6.65M |
| Ley Mage | 6.61M | 6.57M |
| Assassin | 9.57M | 9.32M (−3%, the bench's order of casting) |

The bench presses whatever is ready, so it finds few of the loops; a player who follows them gains more, most of all
the Frostbinder and the Ley Mage, whose twists are mostly harder hits. On packs every kit gains, from the reactions.

## Every kit's loop

### Berserker

The loop: Breakthrough → Rend → Bloodletter → Whirlwind → Rising Cut → Groundbreaker → Red Road → Send Off → Blood Frenzy → Crimson Oath → Breakthrough.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Rend | Breakthrough | **Rake** | the claws rake back a beat later: the first enemy they caught is struck again for 35%. |
| Bloodletter | Rend | **Open Vein** | the blood leaps to the 2 nearest other enemies within 6 m (30% of the hit), and everything it strikes is Gashed. |
| Whirlwind | Bloodletter | **Red Tide** | the spin opens by dragging everything it strikes right up to you. |
| Rising Cut | Whirlwind | **Uppercut** | out of the spin, the cut lifts them off their feet: stunned for 0.6 seconds (a boss keeps its feet). |
| Groundbreaker | Rising Cut | **Earthfall** | what was lifted is slammed down: everything it strikes is Gashed and slowed by 60% for 3 seconds. |
| Red Road | Groundbreaker | **Stampede** | the charge over broken ground comes back 3 seconds sooner and gives you 4% of your health. |
| Send Off | Red Road | **Over the Edge** | the kick at the end of a charge always crits, and bursts round the one it sends: everything within 3.5 m takes 30%. |
| Blood Frenzy | Send Off | **Gleeful** | the frenzy wakes on a good kick: 5% of your health back, and Rend is ready at once. |
| Crimson Oath | Blood Frenzy | **Oath of Blood** | sworn in a frenzy, the roar stuns what it strikes for 0.8 seconds (a boss keeps its feet), and Whirlwind comes 3 seconds sooner. |
| Breakthrough | Crimson Oath | **Red Charge** | the dash with the oath fresh comes back 4 seconds sooner and Gashes everything it cuts through. |

New chain reactions on an enemy your Rend has Gashed (5 seconds) (Gashed): Breakthrough, **Bloodtrail**; Rising Cut, **Hamstring**; Groundbreaker, **Faultline**; Red Road, **Gore**.

### Bulwark

The loop: Breakthrough → Shield Bash → Shield Toss → Cleave → Rising Cut → Groundbreaker → Dawn's Call → Whirlwind → Brace → Hold the Line → Breakthrough.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Shield Bash | Breakthrough | **Shoulder Charge** | out of the dash, the bash knocks them flat: stunned for half a second (a boss keeps its feet). |
| Shield Toss | Shield Bash | **Rebound** | the shield thrown off a bash flies 20% harder and comes back 3 seconds sooner. |
| Cleave | Shield Toss | **Follow Through** | the cleave behind the shield hits 15% harder and slows what it strikes by 30% for 2 seconds. |
| Rising Cut | Cleave | **Shield Lift** | the cut out of a cleave taunts everything it lifts for 3 seconds. |
| Groundbreaker | Rising Cut | **Bedrock** | the ground you break gives you 4% of your health, and everything it strikes must fight you for 3 seconds. |
| Dawn's Call | Groundbreaker | **High Noon** | called while the ground is broken, the light taunts everything it draws in, and Hold the Line comes 4 seconds sooner. |
| Whirlwind | Dawn's Call | **Gathered In** | the spin into what the light drew together hits 20% harder. |
| Brace | Whirlwind | **Iron Stance** | bracing out of the spin: 6% of your health back. |
| Hold the Line | Brace | **Unbroken** | from behind the shield: Hold the Line comes back 8 seconds sooner, and every other skill 2 seconds sooner. |
| Breakthrough | Hold the Line | **Vanguard** | the dash out of the line comes back 4 seconds sooner and stuns what it cuts through for 0.4 seconds. |

New chain reactions on an enemy you have taunted (Taunted): Breakthrough, **Shoulder Through**; Rising Cut, **Lift the Guard**; Groundbreaker, **Shake the Ground**; Dawn's Call, **Sun on the Shield**.

### Samurai

The loop: Swift Step → Iai Slash → Flash Draw → Crescent Moon → Rising Cut → Groundbreaker → Waiting Blade → Sheathed Cut → Quiet Sheath → Way of the Sword → Swift Step.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Iai Slash | Swift Step | **Flash Step** | out of Swift Step, the slash always crits. |
| Flash Draw | Iai Slash | **Return Cut** | drawn as you land, it cuts twice: the first enemy is cut again a beat later for 40%. |
| Crescent Moon | Flash Draw | **Waxing** | every enemy the crescent cuts takes one more Open Wound. |
| Rising Cut | Crescent Moon | **Moonrise** | the cut under the crescent lifts them: stunned for half a second (a boss keeps its feet). |
| Groundbreaker | Rising Cut | **Fallen Petals** | what falls is cut on the ground: one more Open Wound each, and slowed by 40% for 2 seconds. |
| Waiting Blade | Groundbreaker | **Patience** | the blade thrown into broken ground comes back 3 seconds sooner. |
| Sheathed Cut | Waiting Blade | **Drawn Breath** | the cut from the waiting blade opens 20% deeper. |
| Quiet Sheath | Sheathed Cut | **Still Water** | sheathed as the wound opens: Iai Slash and Flash Draw come 2 seconds sooner. |
| Way of the Sword | Quiet Sheath | **Empty Mind** | the Way taken from stillness: every other skill comes back 3 seconds sooner. |
| Swift Step | Way of the Sword | **Wind Through Grass** | the step comes back 3 seconds sooner and leaves an Open Wound on everything it cuts. |

New chain reactions on an enemy with 3 or more Open Wounds (Open Wounds): Swift Step, **Passing Wind**; Rising Cut, **Rising Petals**; Groundbreaker, **Broken Earth**; Waiting Blade, **Blade in the Wound**.

### Sharpshooter

The loop: Evasive Roll → Scatter Shot → Pinning Shot → Piercing Shot → Ricochet → Circling Wyrm → Skyfall → Steady Breath → Long Draw → Deadeye → Evasive Roll.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Scatter Shot | Evasive Roll | **Rolling Volley** | loosed out of a roll, the scatter hits 20% harder and slows by 50% for 2 seconds. |
| Pinning Shot | Scatter Shot | **Stake Down** | the scattered are pinned where they stand: stunned for 0.6 seconds (a boss keeps its feet). |
| Piercing Shot | Pinning Shot | **Through the Pinned** | the arrow through what is pinned always crits. |
| Ricochet | Piercing Shot | **Wild Bounce** | the ricochet hits 20% harder, and your wyrm turns to what it struck. |
| Circling Wyrm | Ricochet | **Scent of Blood** | loosed after the ricochet, the wyrm comes back 3 seconds sooner. |
| Skyfall | Circling Wyrm | **Wyrm Spotter** | with the wyrm to show where, the arrow from the sky always crits. |
| Steady Breath | Skyfall | **Held Breath** | breathing as the sky falls: Long Draw comes 4 seconds sooner. |
| Long Draw | Steady Breath | **Full Draw** | drawn on a steady breath, the arrow flies 25% harder still. |
| Deadeye | Long Draw | **Second Dragon** | loosed after a long draw, Deadeye comes back 5 seconds sooner. |
| Evasive Roll | Deadeye | **Victory Roll** | the roll after Deadeye comes back 4 seconds sooner and gives you 4% of your health. |

New chain reactions on an enemy your wyrm is circling (Circling Wyrm): Piercing Shot, **Wyrm-guided**; Pinning Shot, **Pinned for the Wyrm**; Scatter Shot, **Wyrm Swarm**.

### Windrunner

The loop: Evasive Roll → Headwind → Gale Arrow → Barrage → Pinning Shot → Scatter Shot → Crosswind → Turning Wind → Slipstream → Evasive Roll.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Headwind | Evasive Roll | **Second Gust** | out of a roll, the gust comes back 2 seconds sooner and throws them 2 m further. |
| Gale Arrow | Headwind | **Tailgust** | the arrow riding the gust always crits. |
| Barrage | Gale Arrow | **Gale Volley** | the barrage behind a gale arrow hits 20% harder. |
| Pinning Shot | Barrage | **Nail the Wind** | the heavy arrow after a barrage pins them: stunned for half a second (a boss keeps its feet). |
| Scatter Shot | Pinning Shot | **Scatter the Pinned** | everything the scatter strikes is Windswept and slowed by 40% for 2 seconds. |
| Crosswind | Scatter Shot | **Long Lane** | the lane laid after a scatter brings Turning Wind 4 seconds sooner. |
| Turning Wind | Crosswind | **Eye Wall** | the turning wind at the end of a lane drags what it strikes to you. |
| Slipstream | Turning Wind | **Riding the Gyre** | Evasive Roll is ready at once. |
| Evasive Roll | Slipstream | **Slipstream Roll** | rolling into the current: Headwind comes 3 seconds sooner and you get 3% of your health. |

New chain reactions on an enemy Headwind has left Windswept (5 seconds) (Windswept): Scatter Shot, **Squall**.

### Grovekeeper

The loop: Leaf on the Wind → Thorn Lash → Pinning Shot → Scatter Shot → Call Spirit → Spirit Song → Heartwood → Uproot → Sap Gift → Heart of the Grove → Leaf on the Wind.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Thorn Lash | Leaf on the Wind | **Whipwind** | out of the bound, the lash hits 30% harder and leaves everything it strikes Thorned. |
| Pinning Shot | Thorn Lash | **Briar Pin** | the arrow after the lash pins them in briars: stunned for half a second (a boss keeps its feet) and Thorned. |
| Scatter Shot | Pinning Shot | **Seed Scatter** | the scatter sows thorns: 25% harder, and everything it strikes is Thorned. |
| Call Spirit | Scatter Shot | **Quickroot** | planted on sown ground: Spirit Song comes 3 seconds sooner. |
| Spirit Song | Call Spirit | **Chorus** | sung as a spirit takes root: every other skill 1 second sooner, and 3% of your health back. |
| Heartwood | Spirit Song | **Old Heart** | planted to the song, Heartwood comes back 4 seconds sooner. |
| Uproot | Heartwood | **Deep Roots Run** | the spirits leap from beside the sapling 30% harder and stun where they land for 0.4 seconds (a boss keeps its feet). |
| Sap Gift | Uproot | **Spring Sap** | the gift after the uprooting gives you 5% of your health, and the briars leave what they lash Thorned. |
| Heart of the Grove | Sap Gift | **Grove Wakes** | the grove wakes to the gift: every other skill comes back 3 seconds sooner. |
| Leaf on the Wind | Heart of the Grove | **Falling Leaf** | the bound from the grove comes back 4 seconds sooner. |

New chain reactions on an enemy your spirits have shot in the last 4 seconds (Thorned): Thorn Lash, **Bramble**; Pinning Shot, **Root Bind**; Scatter Shot, **Thornburst**; Uproot, **Root Crash**.

### Assassin

The loop: Ambush → Shadowstrike → Black Needle → Whirl of Blades → Twin Fangs → Death Lotus → Hush → There and Back → Death's Cross → Requiem → Ambush.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Shadowstrike | Ambush | **From the Dark** | out of an Ambush, the stab always crits. |
| Black Needle | Shadowstrike | **Pinned Shadow** | the needle after the stab pins what it passes through: stunned for 0.6 seconds (a boss keeps its feet) and Exposed. |
| Whirl of Blades | Black Needle | **Reel In** | the whirl after a needle reels everything it cuts in to you. |
| Twin Fangs | Whirl of Blades | **Crossed Fangs** | the fangs out of the whirl cut twice: the first enemy is cut again a beat later for 35%. |
| Death Lotus | Twin Fangs | **Blooming** | the lotus after the fangs comes back 5 seconds sooner. |
| Hush | Death Lotus | **Hush Now** | thrown into the bloom, the knife comes back 3 seconds sooner and leaves what it strikes Exposed. |
| There and Back | Hush | **Silent Return** | the dash after the knife brings Shadowstrike 4 seconds sooner. |
| Death's Cross | There and Back | **Crossroads** | the cross laid where you came back falls 20% harder. |
| Requiem | Death's Cross | **Last Rites** | the Requiem after the cross comes back 6 seconds sooner and gives you 5% of your health. |
| Ambush | Requiem | **Vanish** | the Ambush out of a Requiem comes back 6 seconds sooner. |

New chain reactions on an Exposed enemy (Exposed): Twin Fangs, **Fang and Fang**.

### Shadowdancer

The loop: Nightstep → Starglass Kunai → Twin Fangs → Whirl of Blades → Twin Fangs → Hanging Blades → Moon Arc → Cast Shadow → Eclipse → Night's Verdict → Nightstep.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Starglass Kunai | Nightstep | **Star Step** | out of Nightstep, the kunai leaves what it strikes Bladed. |
| Twin Fangs | Starglass Kunai | **Follow the Star** | the fangs after the kunai slow what they cut by 40% for 2 seconds. |
| Whirl of Blades | Twin Fangs | **Spin the Fangs** | the whirl after the fangs draws everything it cuts in to you. |
| Twin Fangs | Whirl of Blades | **Crescent Cut** | the fangs out of the whirl stun what they cut for 0.4 seconds (a boss keeps its feet). |
| Hanging Blades | Twin Fangs | **Ready Blades** | the blades thrown after the fangs come back 3 seconds sooner. |
| Moon Arc | Hanging Blades | **Moonlit Path** | the crescent along the hanging blades stuns what it cuts for 0.4 seconds (a boss keeps its feet) and leaves it Bladed. |
| Cast Shadow | Moon Arc | **Long Shadow** | the shadow thrown after the moon comes back 3 seconds sooner. |
| Eclipse | Cast Shadow | **Umbra** | trading places with a fresh shadow brings Hanging Blades 3 seconds sooner. |
| Night's Verdict | Eclipse | **Midnight** | the Verdict after an Eclipse gives you 5% of your health. |
| Nightstep | Night's Verdict | **Dawn Step** | Nightstep after the Verdict comes back 3 seconds sooner. |

New chain reactions on an enemy Hanging Blades has cut in the last 5 seconds (Bladed): Twin Fangs, **Crossing Blades**; Twin Fangs, **Blade Ring**.

### Corsair

The loop: Grapple Hook → Whirl of Blades → Twin Fangs → Quick Draw → Flintlock Shot → Boarding Hook → Chain Shot → Loaded Dice → Double or Nothing → Ghost Tide → Grapple Hook.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Whirl of Blades | Grapple Hook | **Boarding Spin** | landing off the grapple, the whirl cuts 30% harder. |
| Twin Fangs | Whirl of Blades | **Cutlass Work** | the fangs after the whirl cut 25% harder and leave what they strike Rigged. |
| Quick Draw | Twin Fangs | **Hip Fire** | the shot from the hip after the blades always crits. |
| Flintlock Shot | Quick Draw | **Second Barrel** | the other barrel follows: the one you shot is shot again a beat later for 50%. |
| Boarding Hook | Flintlock Shot | **Powder Hook** | the hook fired through the smoke comes back 3 seconds sooner. |
| Chain Shot | Boarding Hook | **Haul and Bind** | the chain shot at what you hauled in hits 30% harder and stuns what it binds for half a second (a boss keeps its feet). |
| Loaded Dice | Chain Shot | **Hot Dice** | dice rolled with the chain still swinging: Double or Nothing comes 5 seconds sooner. |
| Double or Nothing | Loaded Dice | **Loaded Odds** | the wager made on a fresh roll comes back 6 seconds sooner. |
| Ghost Tide | Double or Nothing | **Ghost Wager** | the tide called on a wager: every other skill comes back 3 seconds sooner. |
| Grapple Hook | Ghost Tide | **Swing Aboard** | the grapple off the ghost ship comes back 3 seconds sooner. |

New chain reactions on an enemy your Boarding Hook or Chain Shot caught in the last 6 seconds (Rigged): Quick Draw, **Ricochet Round**; Whirl of Blades, **Tangled Rigging**.

### Pyromancer

The loop: Flamestep → Ember Lance → Searing Chain → Flame Fan → Cinder Ring → Line of Fire → Cinder Chain → Sun Wheel → Backdraft → Phoenix → Flamestep.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Ember Lance | Flamestep | **Trailfire** | the lance out of a Flamestep sets 2 more burns on everything it passes through. |
| Searing Chain | Ember Lance | **Lashing Flame** | the chain after the lance lashes 15% harder. |
| Flame Fan | Searing Chain | **Fanned Flames** | the fan after the chain sets 2 more burns on what it strikes and slows it by 30% for 2 seconds. |
| Cinder Ring | Flame Fan | **Ring of Ash** | the ring after the fan stuns what it strikes for 0.4 seconds (a boss keeps its feet) and sets 2 more burns. |
| Line of Fire | Cinder Ring | **Firebreak** | the line drawn after the ring comes back 2 seconds sooner. |
| Cinder Chain | Line of Fire | **Kindled Row** | cinders laid along the line burst 20% harder and come back 2 seconds sooner. |
| Sun Wheel | Cinder Chain | **Sunrise** | the wheel rolled through the cinders burns 25% harder. |
| Backdraft | Sun Wheel | **Inferno Draw** | the backdraft after a sun wheel always crits. |
| Phoenix | Backdraft | **Rebirth** | the Phoenix rising from the backdraft gives you 8% of your health. |
| Flamestep | Phoenix | **Phoenix Step** | the Flamestep after the Phoenix comes back 3 seconds sooner. |

New chain reactions on an enemy with 3 or more burns (Burning): Line of Fire, **Wildfire**; Flamestep, **Ember Wake**; Ember Lance, **Lance of Cinders**; Flame Fan, **Spreading Fan**; Cinder Ring, **Ember Ring**.

### Frostbinder

The loop: Rimestep → Rime Lance → Frost Lance → Icicle Fan → Frozen Orb → Frost Ring → Deep Freeze → Rime Brand → Glacier → Winter's Edge → Rimestep.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Rime Lance | Rimestep | **Rimed Path** | the lance out of a Rimestep leaves 2 more Hoarfrost on everything it passes through. |
| Frost Lance | Rime Lance | **Lance Pair** | the Frost Lance after the Rime Lance strikes 20% harder. |
| Icicle Fan | Frost Lance | **Shardspray** | the icicles after the Frost Lance always crit. |
| Frozen Orb | Icicle Fan | **Heavy Orb** | the orb sent after the icicles cuts and shatters 25% harder. |
| Frost Ring | Frozen Orb | **Cold Snap** | the ring after the orb freezes them in their steps: stunned for half a second (a boss keeps its feet). |
| Deep Freeze | Frost Ring | **Flash Frozen** | Deep Freeze after the ring comes back 3 seconds sooner. |
| Rime Brand | Deep Freeze | **Brand the Ice** | the brand laid round the ice strikes 25% harder. |
| Glacier | Rime Brand | **Calving** | the glacier after the brand hits 20% harder and stuns for 0.4 seconds (a boss keeps its feet). |
| Winter's Edge | Glacier | **Deep Winter** | Winter's Edge drawn from the glacier gives you 6% of your health, and every other skill comes 2 seconds sooner. |
| Rimestep | Winter's Edge | **Ice Step** | the Rimestep after the sword comes back 3 seconds sooner. |

New chain reactions on an enemy with 2 or more Hoarfrost, or held in ice (Hoarfrost): Frozen Orb, **Orbit of Shards**; Rimestep, **Fissure**; Rime Lance, **Splinter Lance**; Icicle Fan, **Icicle Rain**; Frost Ring, **Hard Frost**.

### Ley Mage

The loop: Ley Step → Ley Lance → Ley Bolt → Ley Fan → Ley Ring → Ley Circle → Second Circle → Ley Tether → Ley Walk → Cataclysm → Ley Step.

| Skill | Right after | Follow-up | Its twist |
|---|---|---|---|
| Ley Lance | Ley Step | **Stepping Mark** | the lance out of a Ley Step strikes 20% harder. |
| Ley Bolt | Ley Lance | **Along the Line** | the bolt along the lance strikes 20% harder. |
| Ley Fan | Ley Bolt | **Fan the Lines** | the fan after the bolt leaves everything it strikes bearing your Ley Mark. |
| Ley Ring | Ley Fan | **Ring of Lines** | the ring after the fan stuns what it strikes for 0.4 seconds (a boss keeps its feet). |
| Ley Circle | Ley Ring | **Inner Circle** | the circle drawn after the ring comes back 3 seconds sooner. |
| Second Circle | Ley Circle | **Circles Meet** | the second circle drawn inside the first rings 25% harder. |
| Ley Tether | Second Circle | **Taut Line** | the tether across the circles stuns what it binds for half a second (a boss keeps its feet) and marks it. |
| Ley Walk | Ley Tether | **Undercurrent** | the walk under a tether breaks the ground 30% harder. |
| Cataclysm | Ley Walk | **Surfacing** | the Cataclysm called as you surface always crits. |
| Ley Step | Cataclysm | **Aftershock Step** | the Ley Step after the Cataclysm comes back 3 seconds sooner. |

New chain reactions on an enemy that bears your Ley Mark (Ley Mark): Ley Bolt, **Bolt Along the Line**; Ley Circle, **Charged Circle**; Ley Step, **Ley Flare**; Ley Ring, **Ring Resonance**; Ley Walk, **Eruption Line**.

