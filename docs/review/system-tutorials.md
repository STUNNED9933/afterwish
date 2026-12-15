# System tutorials — work in progress

Five short guides are implemented behind `CONFIG.SYSTEM_TUTORIALS`, which defaults to `false`. They start when the player opens Potential, an individual Flames panel, Link Skills, the Sigils section of Stats, or Hyper Stats. They use the existing tutorial queue, Skip control and account-seen mechanism. The lessons do not require the player to spend an item or points.

The disposable offline browser smoke test checks the flag default, each opening trigger, highlighted targets on the first two steps, Skip, and that a skipped Link Skills guide does not immediately reopen. Build and contract checks pass. The Windows full test run stops at the existing account test for Unix file permissions; a Linux full-suite run is required.

Before review, capture before-and-after screenshots at both 1366×768 and 1920×1080, inspect the tutorial cards and highlights in each window, and verify seen state on a second character / connected account. The current test uses a synthetic local character to reach the relevant screens; it is not an end-to-end progression test.
