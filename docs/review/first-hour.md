# First-hour review (in progress)

This is a partial review. It does not yet cover the first quests or job advancement. Screenshots use a clean offline browser profile at 1366×768 and the baseline `main` build; graphics were set to low for headless software rendering.

## Opening: a later quest competes with the first instruction

![The opening's first movement instruction alongside the quest guide](screenshots/opening-follow-1366.png)

At the first movement step in Bram's Yard the quest guide already highlights “The Road Out” and says Elder Wren in Haven has it. The player's immediate instruction is to follow the light to Bram, so the separate, more distant quest can compete for attention. Consider suppressing or deferring the general quest guide during the opening, while keeping the opening's own instructions visible. Check that the guide returns after both finishing and skipping the opening.

## Weapon tutorial: the named gift is not labeled in the inventory

![The weapon tutorial with the inventory open](screenshots/opening-inventory-1366.png)

The prompt asks the player to click “Bram's Sword,” but the bag shows an unlabeled item icon; its name is not visible until the player finds or inspects it. The dialogue and prompt also overlap a substantial part of the inventory. Highlight the gift slot and show its name while this lesson is active, positioning the prompt so the relevant items stay visible. Confirm the equivalent Bow, Daggers and Staff lessons for the other classes.

## Character creation: subclass names are clipped

![Subclass selection at 1366×768](screenshots/creation-1366.png)

Long subclass names in the bottom strip, including Shadowdancer, run past the thumbnail edge and are cut off. The thumbnails are fixed at 78 px wide and hide overflow. Let labels wrap or adjust the sizing while keeping every option readable and the strip usable on smaller displays. Compare all names and classes at both requested resolutions before proposing a UI change.

## Opening capture

![Warrior opening at 1366×768](screenshots/opening-warrior-1366.png)

The `?opening` test URL successfully reaches the real opening for a new Warrior. The browser run progressed through the story cards, walking to Bram, equipping his gift, parrying and dodging. [The capture after the dodge](screenshots/opening-after-dodge-1366.png) shows the resulting screen. The first fight and quest steps have not yet been reviewed.

## Remaining review

The four class creation and select screens were captured. The first attempt captured loading rather than the opening. The second reached Haven, but did not show the opening: `openingDue` intentionally suppresses it for automated browsers unless `?opening` is present. A corrected run with that URL is capturing the first opening card; actually play each class through the rest of the opening, early quests and first job advancement, record screenshots and prioritize findings. The review is incomplete until those steps are done.

The automated Warrior run passed parry and dodge but timed out waiting for the Husk lesson after 60 seconds. The software-rendered browser ran slowly, and dialogue was still queued in the last screenshot, so this is inconclusive and is not recorded as a confirmed game defect. Rerun with normal frame rates or an instrumented game clock before diagnosing it.
