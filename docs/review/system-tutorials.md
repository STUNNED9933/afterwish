# System tutorials — review in progress

Five short guides are implemented behind `CONFIG.SYSTEM_TUTORIALS`, which defaults to `false`. They start when the player opens Potential, an individual Flames panel, Link Skills, the Sigils section of Stats, or Hyper Stats. They use the existing tutorial queue, Skip control and account-seen mechanism. The lessons do not require the player to spend an item or points.

The browser smoke test checks the flag default, each trigger, highlighted targets on the first two steps, Skip, repeat suppression, and a second offline character skipping a seen Link Skills guide. A separate disposable-account test checks all five IDs through the simulation save, account-store restart, and summary of an account with two characters. This does not replace a live online account test.

The captures use a synthetic offline level-120 Warrior, low graphics and software rendering. Each pair shows the same window with the flag off and on. The capture waits for the first-step highlight to match its target before taking the picture.

| System | 1366×768 | 1920×1080 |
| --- | --- | --- |
| Cubes | [before](system-tutorials/cubes-before-1366.png) · [after](system-tutorials/cubes-after-1366.png) | [before](system-tutorials/cubes-before-1920.png) · [after](system-tutorials/cubes-after-1920.png) |
| Flames | [before](system-tutorials/flames-before-1366.png) · [after](system-tutorials/flames-after-1366.png) | [before](system-tutorials/flames-before-1920.png) · [after](system-tutorials/flames-after-1920.png) |
| Links | [before](system-tutorials/links-before-1366.png) · [after](system-tutorials/links-after-1366.png) | [before](system-tutorials/links-before-1920.png) · [after](system-tutorials/links-after-1920.png) |
| Sigils | [before](system-tutorials/sigils-before-1366.png) · [after](system-tutorials/sigils-after-1366.png) | [before](system-tutorials/sigils-before-1920.png) · [after](system-tutorials/sigils-after-1920.png) |
| Hyper Stats | [before](system-tutorials/hyper-before-1366.png) · [after](system-tutorials/hyper-after-1366.png) | [before](system-tutorials/hyper-before-1920.png) · [after](system-tutorials/hyper-after-1920.png) |

At 1366×768 the baseline Skills window can extend below the screen when the Sigils section is present. The first-step card and highlight are visible, but the underlying window needs the separately reviewed Skills sizing fix and a combined recheck. These synthetic fixtures are not a progression playthrough.
