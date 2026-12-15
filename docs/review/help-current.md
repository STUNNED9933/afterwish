# Help text review

The world tips describe brush, the level-up burst, discovered-map travel, unique names, the Name Change Token and leaving a party on logout. The default key descriptions also reflect the current bindings: Shift-click attacks while moving, the backtick stops, L opens skills, and G/H hold masteries.

Screenshots in `help-current/` show the baseline and revised Help at 1366×768 and 1920×1080. The 1366 view is scrolled inside the Help window to show the revised section. The revised view was checked for readable text and page overflow; the page itself did not scroll at either size. Captures use a disposable offline character and the Playwright script `test/codex-help-probe.mjs` with a locally installed Chrome.

`npm run build`, the brush, level-burst and name checks, and `npm run check` pass. On Windows the unchanged full suite fails the accounts test's Unix file-permission assertion; run `npm test` on Linux before opening a pull request. The branch does not change game rules.
