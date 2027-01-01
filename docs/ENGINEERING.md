# Engineering handoff

## Run and package

Open [yaksha-dupata.html](../yaksha-dupata.html) in desktop Chrome. Distribute the HTML with its sibling dist directory. Input, audio and pointer capture start from a user gesture. Local saves depend on the browser profile and environment. Browser narration is disabled.

## Version control

The Git repository uses `main` and the GitHub `origin` configured for this project. Commit source, docs, assets, generated `dist` and the retained `_backup_v1` archive. Do not commit `node_modules`; restore dependencies with `npm ci` using the lockfile. Push committed work with `git push -u origin main` on the first push and `git push` afterward. Do not commit local credentials or browser saves.

For development, install Node.js with npm. From the project root use `npm ci` for a clean dependency setup when needed. Run `node build.js` after changing source or models. Reload the page. HTML and inline CSS are served directly. Run `node tools/document-campaign.mjs` after changing story or cinematic data. This regenerates the whole [campaign sheet](CAMPAIGN.md). The exporter imports the self-contained story module and reads the current line-oriented scene table. If that format changes, update the exporter.

| Path | Responsibility |
| --- | --- |
| [HTML](../yaksha-dupata.html) | Entry page, menus, overlays, radar, subtitles and layout |
| [main.js](../src/main.js) | Renderer, postprocessing, input, camera, collision response, cast, props, campaign transitions, combat, bosses, journal, films, saves and HUD |
| [story.js](../src/story.js) | Ordered mission definitions, chapter names, dialogue, durations and waves |
| [actors.js](../src/actors.js) | GLB loading, rig cloning, animation playback, equipment and torch |
| [world.js](../src/world.js) | Terrain height, spatial limits, house, water, instancing, wind and foreground visibility shader |
| [audio.js](../src/audio.js) | Opt-in Web Audio effects, visibility muting |
| [island.js](../src/island.js) | Trail state, landmarks, procedural animal models, movement and interactions |
| [build.js](../build.js) | Filters GLB clips and buffers, writes embedded models to dist/assets.js, bundles the entry with esbuild into dist/game.js |
| [package.json](../package.json) and package-lock.json | Three.js and esbuild dependencies, locked installation |
| assets/models | Source GLBs. Preserve filenames because loaders and attachments reference them. |

The current build graph starts at src/main.js. Root battle.js and _backup_v1 are legacy material. Do not assume an edit there affects the playable build. Keep source assets and build instructions together. The package test script is a placeholder, so a successful bundle is the only build evidence it is reasonable to infer from build output.

## Runtime contracts

- Loading builds terrain and loads embedded assets, then shows the title. Starting initializes audio, world state and the opening film. Continue restores the current objective. The main loop gates movement and enemy updates on play mode, blends lights and renders through the postprocessing composer. Menu, film, sleep, death and combat have separate state effects.
- A mission carries chapter, X/Z, label, speaker, line, type, hold duration and optional ambush, waves or boss fields. The default interaction duration is 0.6 seconds. setup reconstructs prop visibility, cast and door collision. finishMission applies the action, choice, transition or ending. Some NPC triggers compare exact English labels. Search main.js before renaming dialogue labels.
- Player and enemy clips use shared skeleton conventions. The player is currently Rogue. The build retains hero clips on Rogue_Hooded and skeleton clips on Skeleton_Warrior. Adding a clip requires checking the build allowlist, actual source animation, rig compatibility and playback. The right hand socket is handslotr.
- Tree instances share a material. The shader masks fragments in front of sightTarget. Keep the camera target synchronized in title, gameplay and film views. Terrain and house checks also shorten the camera boom. Check each separately when diagnosing occlusion.
- Browser localStorage key `yaksha5` contains revision 2, index, choices and pos. Position is [x,y,z]. Old indices 0, 1 and 2 map to 1, 4 and 9. Later old indices shift by seven. HP, stamina, enemies, film position, timer progress and voice settings are not serialized. A new journey writes a new checkpoint. Ending replay clears the save. Use a separate browser profile for destructive save experiments.
- Before reordering missions, preserve the old table, decide migration behavior and change the revision and reader together. A stable ID migration is proposed. No cloud save or server dependency is implied.

## Provenance

[The included license](../assets/LICENSE-KayKit.txt) identifies Kay Lousberg's KayKit Adventurers Character Pack 1.0 as CC0. The project also contains skeleton and furnishing models. The available notice alone does not establish individual provenance for every file. Retain notices, record source pack, author, acquisition, license and transformations for additions. For a port, keep original GLBs alongside any engine imports and separately track voice permissions if recorded dialogue replaces synthesis.

For failures and manual review routes see [Issues](ISSUES.md). Use [History](HISTORY.md) for the result of each build, play session or migration.

### Island and sound settings

Free exploration stores completed chain-step keys and position under `yaksha.island.v1` on discoveries and Quit to title. Story mode stores an optional discoveries array in `yaksha5`. Existing saves default to no discoveries. `yaksha.effects` is off unless explicitly saved as on. No speech utterances are created. Audio is muted outside play and in hidden tabs. The coastline function in world.js is shared with both maps and collision. Keep the ocean shader formula synchronized with it. Preserve task keys when extending src/island.js.
