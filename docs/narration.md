# FORMA — narration script

The single source for every narration line, in the order the experience plays them. The app reads this file for the
subtitles and for the scene timing; `npm run vo` reads the same file and makes the voice-over audio
(public/audio/vo/<id>.mp3 plus manifest.json with the sentence timing). Edit a line here, run `npm run vo`, rebuild.

Format: `## <id> · <title>`, then the text. A blank line is a longer pause. Lines starting with `>` are notes and are not spoken.
Ids: `scene-NN` plays when the scene opens; `scene-NN-<beat>` plays at that beat inside the scene.

## scene-01 · The Optimised City
Welcome to 2037.

Technology has transformed almost every aspect of human life. But one of the biggest changes has been something far more personal.

The human face.

What was once natural and unique has become something that can be designed, modified, upgraded and maintained.

Beauty is no longer just a personal preference. It has become a measurable standard.

## scene-02 · The Social Mirror
Facial optimisation is part of everyday life. Faces are compared, ranked and quietly approved. A face that was admired last season may already feel out of date. People no longer ask, 'Do I like how I look?' They ask, 'Am I still relevant?'

## scene-03 · The FORMA Clinic
FORMA was created to make facial transformation personal, precise and accessible.

Every transformation begins with a baseline.

The customer's face is scanned and converted into a detailed digital profile.

This profile becomes the reference point for every future modification.

## scene-04 · The Design and Preview Atelier
With the baseline registered, the customer can begin designing their next appearance.

FORMA's AI generates personalised facial profiles based on selected preferences and current design trends.

Before committing, the customer can experience their proposed appearance through a custom Preview Mask.

The future face is no longer just an image on a screen.

It becomes something they can physically experience.

## scene-04-tryon · The Atelier: the mirror try-on
She sees the face FORMA has designed for her, but only through the mask.

The contours are a proposal. Her own face is unchanged underneath, and nothing has been committed.

## scene-04-home · The Atelier: two months later at home
Two months pass. The mask has become part of her evening routine, and other people have noticed.

The compliments arrive without her asking. She has grown used to this face, and the mask no longer feels like enough.

## scene-05 · The Commitment
Once the customer approves the target profile, the transformation is authorised.

The Permanence Ampoule represents the point of commitment.

The customer is no longer simply trying a new appearance.

They are entering a long-term relationship with the FORMA system.

The transformation is permanent, but maintaining the selected profile comes with an ongoing subscription.

## scene-06 · Life After Transformation
Transformation is not the end of the process.

She lifts the Night Wand from its dock and passes it over her own face. The dock only charges and syncs.

Her Season Key authenticates the active profile and provides access to the latest licensed updates.

Maintaining your face has become as routine as charging your phone.

## scene-06-phone · Life After Transformation: her phone
Her phone buzzes. FORMA does not wait to be asked. Upgrades, new profiles, reminders and renewals all arrive in the same place.

## scene-06-upgrade · Life After Transformation: she upgrades
> Plays instead of "later" when she taps Upgrade.

She chooses to upgrade. This time the change is to the face itself, not a filter or a mask.

## scene-06-later · Life After Transformation: she waits
> Plays instead of "upgrade" when she taps Not now.

She chooses not now. The upgrade is applied at renewal.

## scene-07 · Season 07: The Continuous Upgrade
Beauty standards continue to evolve.

Every season introduces new profiles, new preferences and new expectations.

FORMA releases updated facial profiles periodically.

Customers are encouraged to keep upgrading to remain aligned with the latest standard.

What begins as a choice slowly becomes an expectation.

## scene-07-morph · Season 07: the morph at her mirror
No mask this time. No preview. The update is written into her face.

## scene-08 · The Lapse
Life gets busy. One missed session becomes two.

## scene-08-step1 · The Lapse: one month later
At first, nobody notices. Not even her.

## scene-08-step2 · The Lapse: three months later
Nothing breaks. The contours just soften, a little more each week.

## scene-08-step3 · The Lapse: six months later
She no longer looks like Season 07. She no longer looks like herself either.

## scene-08-end · The Lapse: restore unavailable
The original was archived on the day she committed. There is no version of her to go back to.

## scene-09 · The Other Side: Resistance
Not everyone accepted the new standard.

Some began rejecting facial optimisation.

They questioned the idea that identity should be measured, upgraded or maintained through a subscription.

Underground communities emerged to preserve original appearances and challenge the system.

They called themselves the Natural Registry.

## scene-10 · The Original Face
FORMA promised people the freedom to become whoever they wanted.

But somewhere along the way, the freedom to change became the pressure to change.

And the face that once made every person unique became something they had to continuously maintain.

By 2037, your face is no longer something you are born with.

It is something you subscribe to.
