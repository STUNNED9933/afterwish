# Window audit — partial

At 1366×768, a disposable offline Warrior profile was used to open inventory, skills, journal, Ex Voto, map, Help and pause at text sizes 1 and 1.3. The Playwright probe measures the settled layout with reduced motion enabled, visits visible tabs, checks page overflow and presses Escape. It does not cover every locked, contextual, multiplayer or NPC window; it is not a complete window audit.

On the baseline, inventory, journal and Help fit at both text sizes, and the measured Skills tabs kept one size. The map extended below the viewport at both sizes. Skills, Ex Voto and pause also extended below it at text size 1.3. Each of the seven windows closed with Escape. Entrance animations initially caused false measurements, so the settled run is the one reported here.

This branch only caps the map/Waygate card to the viewport and scrolls its content inside the card. A focused browser run at 1366×768 passed for both text sizes, including scrolling to the bottom and Escape. Full audit still reports the other three overflow cases. The 1920×1080 view was also inspected. The screenshots use low graphics and software rendering:

- 1366×768: [before](window-map/before-1366.png), [after](window-map/after-1366.png); [after at text size 1.3](window-map/after-1366-1.3.png)
- 1920×1080: [before](window-map/before-1920.png), [after](window-map/after-1920.png)

Run `node test/codex-window-audit.mjs` after building to exercise the partial audit; it intentionally reports the remaining overflows as failures. Set `AUDIT_WINDOWS=map` for the targeted check, `AUDIT_WIDTH=1920` for the larger viewport, and `CHROME_PATH` to choose the browser. Additional windows, tabs and UI states remain to be covered.
