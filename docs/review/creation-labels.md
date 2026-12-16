# Character-creation labels — work in progress

The existing class-choice strip uses small illustrated tiles for the subclasses; the label on the Shadowdancer tile clipped at both tested desktop sizes. The tiles are slightly wider and their label padding narrower, retaining the existing selection behavior. This is a focused readability fix, not the full requested select/creation screen redesign.

- 1366×768: [before](creation/before-1366.png), [after](creation/after-1366.png)
- 1920×1080: [before](creation/before-1920.png), [after](creation/after-1920.png)

The local browser probe checks every tile's label for clipping and wrapping at those resolutions. Full tests still need a Linux run: the Windows run stops at an unrelated Unix file-permissions check in the account tests.
