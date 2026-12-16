# Ex Voto window text size

At 1366×768 with Text size 1.3, Ex Voto extended below the viewport. The card now caps its height using the current text scale and scrolls its contents inside the window.

The offline browser probe passed for viewport fit, page overflow and Escape at text sizes 1 and 1.3. Captures were inspected at 1366×768 and 1920×1080 using a disposable level-40 Warrior and software rendering:

- 1366×768: [before](window-casebook/before-1366.png), [after](window-casebook/after-1366.png); [before at 1.3](window-casebook/before-1366-1.3.png), [after at 1.3](window-casebook/after-1366-1.3.png)
- 1920×1080: [before](window-casebook/before-1920.png), [after](window-casebook/after-1920.png)

The wider audit remains incomplete. Long unlocked Ex Voto pages and the nested list scrolling deserve additional review. The copied window probe is identical to the one on the map branch; `AUDIT_WINDOWS=casebook` runs this focused check.
