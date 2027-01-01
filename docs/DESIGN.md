# Game design and reconstruction

Read alongside [the mission and shot sheets](CAMPAIGN.md) and [the guide](<../Yaksha Dupata First Prototype Guide.md>). This is a description of the browser design, followed by a proposed port plan.

## Intent

One frightened person wakes in the mud searching for a younger sibling, Seya. Fire makes the road visible and exposes the person carrying it. A house becomes home through small acts of care. The same impulse that saves a child can destroy a community. The healer broke the oath to save his daughter. The final antagonist offers the player a similar bargain.

The four peoples are humans, yakkas, nagas and devas. Their shared oath fractured into four shards. Reveal the personal stakes before the mythology. Aim for fear, relief, responsibility and the weight of promises. A useful opening question is whether the player notices the silence after closing the door.

**Art target from the player.** A Sri Lankan village at night, everyday people with warm natural skin, human silhouettes, a checked sarong and a simple shirt or vest. A short wooden torch is the hero's only carried weapon. Reserve monstrous silhouettes for enemies. The current stylized rigged cast is a production placeholder for this look. Use the other games mentioned in discussion only as references for camera responsiveness and navigation.

## Space, input and feedback

- One continuous third-person map, bounded by an irregular shoreline with approximate radii of 137 and 181 units. Up is Y. Start at (0, 33) facing decreasing Z. The home is centered on (0, 0). The river runs along X 32. Cross at Z -105, -20 or 86. The final ascent runs north along X 0 to Z −50. Sample ground height for actors and projectiles. Keep entrances and the bridge traversable.
- Mouse rotates the view under pointer lock, with drag fallback. Wheel changes camera distance from 3.5 to 11 units, default 5.3. Camera-relative WASD or arrows. Shift sprints. Reduce boom length at buildings and terrain. Cut foreground tree fragments around the sightline. C toggles third and first person. Pitch range is -0.35 to 1.2 radians (-1.2 in first person). Indoors (within 5.4 units of the house centre on both axes) the roof and walls stay solid, mouse look works as outdoors, the camera stays inside the room with a boom of at most 4.5 units and 72 degree view, and the hero is hidden when the boom drops under 1.1 units. The door shuts unless the hero stands within 2.4 units of it (it stays shut throughout chapter 2). Indoor film shots are clamped inside the walls.
- Normal travel targets 2.85 units/s, combat 4.3, sprint 6.9, guarding 1.55. Blend acceleration and braking. Interpolate facing by the shortest angle. Select idle, walk and run by actual ground speed. Time footsteps by distance. Keep the flame rising when the wrist rotates.
- Show a rotating radar, objective, projected target distance, health, stamina and contextual prompts. Avoid a permanent control legend. Hold E while stationary within 2.4 units to interact. Movement cancels progress. Enter 1.8 units for toy or door, 2.6 for walk triggers. Ambushes start inside 6.5. Resolve enemies before progression. Escape or P pauses during play.

## Campaign rules

Use the [campaign table](CAMPAIGN.md) for every encounter. The normal loop is explore, identify a clue, approach, interact or fight, see the consequence, then checkpoint. Show the active prop. Candles, hearth, well and bed persist. Farm, shrine and temple persist after construction. Both signal fires remain lit after activation.

1. **The torch.** Find a limping child's tracks, elephant and knotted cloth. The bell tests whether the player believes a borrowed voice. Silence draws one minion, ringing draws three. Both include the Bell Keeper. A camp and rice trail lead to two signal fires. Enter the house and hear three knocks.
2. **The house.** Four candles progressively reveal the room. Sweep, clear leaves, stack wood, light the hearth and sleep. Close the door behind the player. Sleep uses a 3.2-second fade sequence and a Level 2 banner. The guide's dream and extra task slot are design targets.
3. **The first day.** A 150-second countdown covers three collections, two shutters and the door. Expiry spawns two rogues. This differs from the earlier 60-second, nonlethal scratching challenge.
4. **People and gods, chapters 4–8.** Rescue Gurunnanse, settle the family, hunter and potter, grow rice, invoke a patron, face Kuveni, escort Seya and build the river temple. Seya follows after recruitment. Village management, ritual economics, flooding and diplomacy are represented by scripted objectives.
5. **The cost, chapters 9–12.** Defend the village, answer a dangerous offer, learn the healer's secret, discover Seya's abduction, take four shards, climb the rock and confront the Hollow One. Army-scale battles are represented by small waves.

| Decision | Current consequence |
| --- | --- |
| Guard or water | Guard multiplies incoming damage by 0.7. Water raises passive healing from 1 to 3 HP/s outside combat. |
| Protect Kuveni's grove or threaten her | Only the promise enables the two cooperative endings. The threat label still mentions a spear. |
| Maha Sona or grain | Fear multiplies outgoing damage by 1.35 and incoming by 1.2. Grain has no implemented harvest system. |
| Join the stone | Oath renewed with the promise, Hollow dawn otherwise. |
| Keep the shards | Iron crown regardless of the promise. |
| Follow Kuveni | Forest queen with the promise, Hollow dawn otherwise. |
| Surrender | Hollow dawn. |

## Combat specification

Start with 100 health and stamina. Left mouse or F chains three strikes for 22, 26 and 40 base damage at 0.24, 0.24 and 0.34 seconds into their attacks. Cost 8 each. Q spins for 45 damage at 0.30 seconds, cost 45. Assist facing within 4.5 units. Hit reach is 2.8 against ordinary enemies and 3.8 against bosses. Right mouse guards frontal blows. Space dodges for 0.48 seconds with 0.45 seconds of protection, cost 22. Sprint drains 14/s. Recover 24/s normally or 8/s guarding. Completing an objective restores up to 15 HP. Death restarts the encounter after three seconds.

Regular roles are pursuing minions, fast rogues, heavy warriors and projectile mages. Current regular health is rounded up after multiplying base values 50, 40, 95 and 45 respectively by 1.16. Damage uses 8, 7, 14 and 11 multiplied by 1.35 and rounded up. Advance waves only when the previous enemies finish dying. Allow roughly two seconds to regroup. Use the encounter counts in the campaign sheet.

| Boss | Location | HP | Damage | Distinct behavior |
| --- | --- | ---: | ---: | --- |
| Bell Keeper | Clearing | 175 | 18 | Three-shot fan, minion reinforcements |
| Thorn Sister | Forest | 290 | 21 | Blinks to a flank at medium range, calls a rogue |
| Ash Marshal | Last road wave | 430 | 29 | Wide heavy strikes, warrior ally |
| Keeper of Tides | Last stair wave | 480 | 19 | Seven shots increasing to eleven below half health |
| Hollow One | Last summit wave | 820 | 20 | Six-shot fan and rogue reinforcements |

Bosses summon at approximately 66% and 33% health. Each call adds their designated ally plus one minion. Display name, health, attack warnings and impact feedback. Increase pressure below half health. Aim for legible danger and recoverable mistakes. Difficulty has not been calibrated by a complete playthrough.

## Scenes and sound

Play the opening on a fresh start. Trigger side scenes after the cloth, healer rescue, family welcome, Seya recruitment and torn page. Suspend combat and input, hide gameplay HUD, frame each subject, move inward from 3.55 to 2.65 units through a 0.42-radian arc and fade between shots. Hold each shot for the greater of 3.5 seconds and 1.55 seconds plus 0.066 seconds per character. Keep subtitles visible. Space, Enter or Escape skips. Return to the saved objective after playback. Dialogue is subtitle-only. The player rejected system voices. Human performances are deferred. Effects are opt-in with M or Settings. No ambient loops or background score.

## Proposed Unreal rebuild sequence

1. Block out the map. Suggested conversion from browser coordinates to Unreal centimeters is forward X = −100 × Z, right Y = 100 × X, height Z = 100 × Y. Check door widths, hero height and step clearance before committing to scale.
2. Build a third-person Character, Enhanced Input actions, spring arm and camera obstruction material. Use an Animation Blueprint with locomotion blends, torch hand socket, action montages and hit notifies. Check feet, wrists and sightlines during a full orbit.
3. Convert the campaign to data assets with stable IDs, triggers, dialogue, choices, waves and next states. Persist progress in SaveGame. Preserve a mapping from the documented numeric indices. Reconstruct completed props and NPC visibility on load.
4. Implement one complete night, bell branches, boss, house and dawn before expanding. Check whether a returning player can identify the next objective without prior context.
5. Build reusable encounter directors, enemy behaviors, warning effects and damage rules. Use Sequencer for shot sheets and localized voice/subtitle tracks. Implement remaining chapters and compare each ending with the table. Decide separately whether to expand the guide's simulation systems.

## Optional exploration

The island is fictional and inspired by Sri Lankan scenery. Follow the irregular sandy shore around a river valley, rice plots, a highland dagoba and coastal palms. The ocean is a visual boundary. The three bridges cross X 32. Start Explore island at (0,56) in daylight with campaign triggers disabled. The same trails are available during the campaign. Tab opens the journal, pauses simulation and allows a trail to replace the gold objective. R completes a nearby activity within 3.1 units outside combat. New steps unlock in order. Each chain is independent.

| Trail | Ordered interactions (X,Z) | Result |
| --- | --- | --- |
| The last outrigger | Boat yard (0,80), Pearl strand (-88,121), South Cape (13,184) | Recover wood and sail. Restore the canoe visually. Sailing is deferred. |
| The lost calf | Meadow (-54,44), grove (-105,25), meadow again | Read tracks and lead the calf to within six units of the herd. |
| Lanterns of the north | Cloud rock (-60,-100), Moon point (-17,-150), Sunrise reef (98,-108) | Ignite three persistent lamps. |
| A naturalist's notes | Deer (60,40), turtles (110,103), birds (133,0) | Record sightings at habitat markers. |

Wildlife follows animated local routes. The calf follows the player during the escort. The journal records discoveries separately from main campaign progress. Story text about rewards does not imply a currency or inventory system.
