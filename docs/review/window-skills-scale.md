# Skills window text size

At 1366×768 with Text size 1.3, the Skills window extended below the viewport because its minimum height did not account for text zoom. Its height now uses the available screen height divided by that zoom, and its content can scroll inside the card. The Skills and Stats tabs keep the same dimensions.

The offline Playwright window probe passed at 1366×768 at text sizes 1 and 1.3 for those visible tabs, Escape and page overflow; the 1920×1080 view was also inspected. These captures show Stats on a disposable level-40 Warrior:

- 1366×768: [before](window-skills/before-1366.png), [after](window-skills/after-1366.png); [before at 1.3](window-skills/before-1366-1.3.png), [after at 1.3](window-skills/after-1366-1.3.png)
- 1920×1080: [before](window-skills/before-1920.png), [after](window-skills/after-1920.png)

Other classes, locked tabs, and other windows still need the wider audit. The copied `test/codex-window-audit.mjs` is the same partial audit introduced on the separate map branch; run with `AUDIT_WINDOWS=skills` for this focused check.
