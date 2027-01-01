# Development history and decision record

## Baseline reconstructed on 2027-01-01

Earlier work is summarized in conversation order. Exact timestamps, authorship of intervening changes and commit hashes are unavailable. The working folder did not report a Git repository during the documentation pass.

| Stage | Requirement or finding | Decision and outcome |
| --- | --- | --- |
| Original concept | Could one village feel tense and alive? | Preserve the [guide](<../Yaksha Dupata First Prototype Guide.md>) with its story, simple leopard experiment and separate torch test. The user requested the torch and house first. The leopard prompt was an example. |
| First HTML prototype | A two-dimensional path, candles, cleaning and sealing were attempted. | The user found the graphics and movement unconvincing. The initial implementation also had an unsafe recursive scratch drawing path. The canvas approach was superseded. |
| Scope expansion | The user explicitly expanded from the opening to the whole campaign and allowed multiple files. | Adopted a continuous Three.js world, twelve chapters, scripted objectives, choices and endings. Kept the double-click entry. The browser experience remains a condensed interpretation. |
| Movement and navigation | The user rejected dragging to steer, persistent control instructions and holding a key to follow a path. | Added camera-relative steering, pointer lock, radar and automatic travel triggers. Deliberate interactions still use holds. Prior F flare and Q dodge controls were superseded. |
| Character iteration | Detached shoulders and buried feet were observed. The user rejected demonic civilian faces, fantasy ornaments and a spear for the player. | Earlier procedural character work separated clothing and skin palettes and introduced a sarong, shirt and torch. Preserve this design goal. The current rigged model differs. |
| Project transition | A later inspection found a bundled src/dist project with KayKit models. | Treat this as the current runtime. The exact migration was not recorded. Avoid claiming older procedural features still exist without checking. |
| Expanded first chapter | The opening felt brief. Ordinary movement always used running clips. Ambush completion could skip combat. | Added tracks, knots, bell choice, camp, rice and beacon sequence. Added walking, speed blending, checkpoint remapping, clearer HUD, lighting and tree clearance. The contributor reported Chrome observations of the opening and bell and clear objective coordinates at this stage. |
| Cinematics and challenge | The player requested dialogue, short automatic stories and harder fights, and reported trees blocking the view. | Added six in-engine sequences, browser speech, four additional bosses, mixed waves, damage tuning, death timer correction and foreground tree masking. Build reported successful. Visual, speech and balance outcomes remain unverified. |

## 2027-01-01 — Establish a durable handoff

- **Request and decision.** Require documentation alongside every development task and preserve a portable description for future engines. Use root AGENTS.md and README.md for discovery, linked Markdown for human decisions and a generated campaign sheet for repetitive data.
- **Changed.** AGENTS.md, README.md, docs/README.md, DESIGN.md, ENGINEERING.md, HISTORY.md, ISSUES.md and CAMPAIGN.md under docs, plus tools/document-campaign.mjs. The original guide and playable files were left intact.
- **Evidence.** Read current source, guide and available conversation. Ran the documentation exporter. It reported 51 objectives and 18 shots. No gameplay changes or playthrough in this documentation task.
- **Limits and follow-up.** Prior work is retrospective. Confirm the latest build against the [issue routes](ISSUES.md). Record any differences and link their resolutions here.

## 2027-01-01 — Closed house interior, view switch and boss spawn crash

- **Request and intended player experience.** The player could not look around freely inside the house and could see outdoors. Indoors should feel like an enclosed house with the same mouse freedom as outside, and the view should be changeable.
- **Starting behavior and evidence.** Indoor pitch was forced to at least 0.85 radians and the roof and near walls were hidden. A full automated run also stalled at a boss with "Cannot access before initialization": the warning ring used the boss actor before it was created.
- **Decision.** Keep the house solid and shorten the camera boom to fit the room. Add first person on C, since V was already taken. Moved the warning ring setup after actor creation.
- **Implementation.** src/main.js (camera, door, indoor light, film clamp, boss spawn), src/world.js (wall above the door, camera collision uses building boxes), yaksha-dupata.html (title key list). Rebuilt dist.
- **Compatibility.** No save format change.
- **Checks.** Headless Chrome on Windows: screenshots inside the house at several angles in both views; scripted run reached the final choice at mission index 50 with no page errors. The script teleports and defeats enemies instantly. Hands-on mouse feel and balance were not tested.
- **Remaining risk.** Other huts block the camera but were not checked visually. See VIEW-01 in [Issues](ISSUES.md).

## Entry template for subsequent tasks

Append a dated entry below. Mark inapplicable fields explicitly. Link the issue or decision when revisiting earlier work.

### YYYY-MM-DD — Short outcome

- **Request and intended player experience**
- **Starting behavior and evidence**
- **Decision, alternatives, rejected ideas and reasons**
- **Implementation, files, assets and dependencies**
- **Compatibility, migration and rollback**
- **Checks performed, environment, results and checks skipped**
- **Remaining risk, status, next action and related documents**

### 2027-01-01 - Quiet audio and island exploration

- The player reported unwanted background speech and an empty, small map. System narration was rejected. Human recordings are deferred. Removed utterances, automated sound loops and whisper cues. Added saved, opt-in effects and Settings.
- Expanded the shore, water, vegetation, village fields, landmarks and crossings in src/world.js. Added src/island.js, four optional chains, animated animals, a journal and daylight exploration. Updated src/main.js, src/audio.js, yaksha-dupata.html, generated dist bundle and handbook.
- Preserved campaign indices. Free exploration uses separate storage. Revert the related source changes together and rebuild to roll back. Existing tabs need a reload. No active game window was identified to silence remotely.
- node build.js succeeded. No browser playthrough or listening check. See ISLAND-01 and AUDIO-01.

### 2027-01-01 - Initialize Git and publish project

- **Request and intended player experience.** Put the current Yaksha Dupata project under version control and publish its files to the user-provided GitHub repository so the project has a durable, shareable source history.
- **Starting behavior and evidence.** The project folder had no `.git` directory, no configured remotes, and the supplied remote advertised no branch refs. Existing project instructions identify `yaksha-dupata.html` plus `dist` as the runnable package and `_backup_v1` as legacy material. `node_modules` was present as installed dependencies.
- **Decision.** Initialize on `main`, include source, documentation, assets, generated `dist`, and `_backup_v1`, and ignore installed dependencies and common local/editor files. Preserve the configured local Git author identity. Add the user-provided HTTPS URL as `origin`.
- **Implementation, files, assets and dependencies.** Added `.gitignore`; updated this record and `ENGINEERING.md`; staged the project for the initial commit. No game runtime or save data changed.
- **Compatibility, migration and rollback.** No game save or runtime compatibility impact. The Git repository can be removed without changing playable files; deleting it would discard version history.
- **Checks performed, environment, results and checks skipped.** Inspected contributor documentation, project layout, existing Git configuration and remote refs. A credential-pattern scan of project text found no matches. `git diff --cached --check` reported trailing whitespace and extra blank lines in existing backup, generated bundle and source files; these were left unchanged. Created root commit `2aa2e63` and `git push -u origin main` succeeded, creating and tracking `origin/main`. No build or playthrough was needed for this repository setup.
- **Remaining risk, status, next action and related documents.** Repository initialization and first push are complete. The remote project is published at the user-provided GitHub URL. See [Engineering](ENGINEERING.md) for repository workflow.
