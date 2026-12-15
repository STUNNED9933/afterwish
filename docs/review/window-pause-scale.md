# Pause window text size

At 1366×768 with Text size 1.3, the pause window extended below the viewport. Its maximum height now accounts for text scale, and its grid row can shrink so the hero details stay visible while the right-hand menu scrolls.

The offline browser probe passed for viewport fit, page overflow and Escape at text sizes 1 and 1.3. A separate check scrolled the menu to its end and confirmed the footer button was fully reachable without clicking it. Captures were inspected at 1366×768 and 1920×1080 using a disposable level-40 Warrior:

- 1366×768: [before](window-pause/before-1366.png), [after](window-pause/after-1366.png); [before at 1.3](window-pause/before-1366-1.3.png), [after at 1.3](window-pause/after-1366-1.3.png)
- 1920×1080: [before](window-pause/before-1920.png), [after](window-pause/after-1920.png)

The broader audit is incomplete. The Settings subpage, other game modes and narrow screens still need independent review. The copied general window probe is the same as the one on the map branch; `AUDIT_WINDOWS=pause` runs this focused check.
