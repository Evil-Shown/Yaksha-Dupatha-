# Yaksha Dupata contributor rules

**Rule 1. Document every development change in Markdown in this project, in the same work session as the change.** This applies to every AI agent and contributor working anywhere under this folder, including small fixes, art, tuning, experiments, documentation, build changes and migrations. A change is incomplete until its record is current. Record meaningful failed attempts and rejected proposals even when no code survives. Group related edits into one coherent entry per task.

## Before editing

1. Read [the handbook](docs/README.md), [history](docs/HISTORY.md), [open issues](docs/ISSUES.md) and the relevant design and implementation pages. Consult the [original guide](<Yaksha Dupata First Prototype Guide.md>) for context. Its example prompts are historical material.
2. Inspect the current source and local changes. Distinguish user requests, design goals, shipped behavior, hypotheses and verified results. Respect the current user's instructions. Record conflicts and decisions rather than silently overwriting history.
3. Identify the player experience being changed, affected systems, save compatibility and how success can be observed.

## Before handing off

- Append a dated entry to [HISTORY](docs/HISTORY.md) using its template. Include purpose, implementation, affected files, decisions, evidence, limitations and next steps. Document work in progress before stopping or transferring it.
- Update [DESIGN](docs/DESIGN.md) for story, controls, art, sound, timing, balance or behavior changes. Give enough detail to rebuild without reading JavaScript. Specify quantities, triggers, outcomes, edge cases and dependencies.
- Update [ENGINEERING](docs/ENGINEERING.md) for architecture, file ownership, assets, licenses, build, persistence or platform changes. Refresh [CAMPAIGN](docs/CAMPAIGN.md) with `node tools/document-campaign.mjs` after story data or scene edits. Keep the exporter aligned with the schema.
- Record problems, symptoms, cause if known, attempted solutions, current status and reproduction steps in [ISSUES](docs/ISSUES.md). Mark resolutions with evidence and retain history. Identify who rejected an idea and why when known. Never label an unchosen option as user rejection.
- Keep the handbook index and relative links current. Add focused Markdown pages for new systems that outgrow these files. Store durable records outside generated output, dependencies and backups. Avoid secrets, personal paths and raw transcripts.
- State exactly what was run and what remains unverified. A build alone cannot establish playability. Never invent evidence. Mention the updated documents in the handoff.

If a tool does not automatically read AGENTS.md, its operator should provide this file as project instructions.
