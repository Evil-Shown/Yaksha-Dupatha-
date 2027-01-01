# Issues, limitations and verification routes

Snapshot dated 2027-01-01. These are investigation and acceptance steps. They do not certify a passing playthrough. Preserve IDs when updating status.

| ID and status | Evidence and attempted remedy | Reproduce or close |
| --- | --- | --- |
| VIEW-01 · Implemented, hands-on unverified | Indoor camera was locked top-down and showed outdoors. Replaced by a closed interior with free look and a C view toggle. Screenshots confirm the enclosure. | Enter the house, orbit fully, stand in each corner, press C, walk out through the door. Confirm nothing outdoors shows while the door is shut. |
| VIS-01 · Reported, fix unverified | Tree trunks and broad canopies blocked the player. Earlier camera shortening and thinning did not solve all angles. The latest build masks foreground fragments in the tree shader. | Orbit near the bell and forest at minimum and maximum zoom, including slopes and films. Confirm player visibility, intact distant trees and no shader errors. |
| ART-01 · Open design gap | The user wants a recognizable villager in a sarong and shirt. A procedural model attempted this. The active build uses the Rogue rig. The threat choice still says “Raise the spear.” | Inspect front and back in daylight and at night, walking and striking. Compare civilian silhouettes, clothing, hand prop and choice wording with [Design](DESIGN.md). |
| TXT-01 · Observed in source | Some first-chapter dialogue contains literal question marks in place of apostrophes or quotation marks. Cause unconfirmed. The exporter preserves the source text. | Inspect the knots and clearing dialogue in src/story.js. Correct source text in UTF-8, regenerate the sheet, rebuild and compare rendered subtitles and speech. |
| FILM-01 · Unverified | Speech depends on browser support and installed voices. Scene timers use text length. Skipping or canceling dialogue may affect playback. | Start fresh, let a scene finish, skip another, toggle V and try without a voice. Confirm subtitles, pointer control, enemy pause and objective restoration. |
| COM-01 · Fixes implemented, unverified | Ambush completion once ran before enemy creation was reflected in combat state. Death timers could cross zero. Early return and timer clamping were added. | Compare both bell outcomes, clear enemies at a low frame rate and confirm progression occurs once. Check that defeated foes stay gone. |
| COM-02 · Balance unknown | Enemy health, damage, waves and boss reinforcements increased. No full run recorded. | Record attempts, duration, incoming damage and stamina at each boss. Check warning readability, summons, retries and stairs for stranded enemies. |
| SAVE-01 · Compatibility unverified | Revision 2 remaps old indices. Choices and positions persist but in-progress encounters and timer progress do not. | In a disposable profile compare fresh, legacy and revision 2 checkpoints before and after the house, grove and ending. Check the day countdown after resuming halfway through chapter 3. |
| SCOPE-01 · Design difference | The guide includes richer village systems, ritual costs, dreams and army-scale combat. The current game uses shorter objectives and encounters. | Decide feature by feature what to expand. Do not assume narrative references prove a mechanic exists. |
| ASSET-01 · Provenance incomplete | The available notice names Adventurers. Other packs need attribution records. | Match each model family to its original pack and preserve the corresponding license before repackaging. |

## Recording evidence

For new issues capture date, environment, starting save or mission ID, inputs, expected and actual behavior, frequency, severity, evidence, suspected or confirmed cause, attempts and owner if known. Link fixes to [History](HISTORY.md). Distinguish “implemented” from “verified fixed.” If an earlier approach is rejected, preserve the reason so the next developer can avoid repeating it.

### 2027-01-01 follow-up

- AUDIO-01 - Implementation changed, verification pending. The earlier speech portion of FILM-01 is superseded. Close older tabs, launch fresh and confirm silent subtitles, M effects, hidden-tab silence and persisted settings. Human voices remain deferred.
- ISLAND-01 - Unverified. Navigate all three bridges, check edge terrain, map and markers, complete all twelve R interactions and reload each mode independently. Check frame rate near palm belts. Wildlife uses simple patrols and direct following without full obstacle navigation. Inspect calf movement near trees and rocks.
