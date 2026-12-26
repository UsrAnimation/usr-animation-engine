# Development Roadmap

Status: Draft v2
Last reviewed: 2026-12-26

Milestones are gates, not calendar promises. A milestone is complete only when its exit criteria are met.

## Phase 0 — Product definition
Work: confirm the prompt-driven Claude workflow, visual identity, production requirements, owner responsibilities, non-goals, and Android-only constraints.

Exit criteria: project charter reviewed; no ambiguity about the absence of a visual editor and the separation between Claude Skills, engine, and orchestration.

## Phase 1 — Architecture and integration research
Work: define engine boundaries, Skill responsibilities, repository conventions, data contracts, job lifecycle, security model, and candidate Claude execution environments. Verify how the selected Claude environment loads Skills, accesses GitHub, runs tools, and receives artifacts.

Exit criteria: architecture reviewed; execution environment and integration approach have evidence; no unresolved issue blocks the foundation.

## Phase 2 — Repository and engineering foundation
Work: establish TypeScript workspace, strict configuration, formatting, linting, tests, continuous integration, documentation conventions, and a minimal example package.

Exit criteria: reproducible install/build; automated checks pass; no unnecessary product features are added.

## Phase 3 — Contracts and reusable Skill foundation
Work: define project, asset, scene, timeline, job, and artifact schemas; add schema validation and versioning; create the first small project Skill with examples and checks; document Skill compatibility.

Exit criteria: schemas and validators are tested; Skill instructions match real engine contracts; invalid inputs fail clearly.

## Phase 4 — Deterministic engine core
Work: implement project loading, asset references, scene model, deterministic time evaluation, and renderer-independent tests.

Exit criteria: sample scene data can be validated and evaluated without Claude or a graphical editor.

## Phase 5 — Visual engine foundation
Work: establish renderer lifecycle and capability checks; implement original 2D character rendering in a stylized 3D environment; add camera and reusable asset interfaces.

Exit criteria: a small automated sample scene renders on a verified target; resources are disposed correctly; visual assets are data-driven.

## Phase 6 — Motion, behavior, timeline, and audio
Work: implement reusable motion, contextual behavior, camera staging, narration/audio tracks, subtitles, and synchronization.

Exit criteria: actions are deterministic for a given scene and time; audio and timeline synchronization are tested.

## Phase 7 — Resumable production pipeline and export
Work: implement job stages, progress, logs, cancellation, retries, chunked rendering, artifact packaging, and output validation.

Exit criteria: a sample production can run through the pipeline; failed stages can resume safely; actual export limits are measured.

## Phase 8 — Claude integration and expanded Skills
Work: connect the selected Claude environment to project Skills and authorized pipeline operations; add research, script, storyboard, scene-generation, review, and revision Skills; validate every generated result.

Exit criteria: a natural-language brief can drive a controlled sample production; core engine remains usable without Claude; permissions and failure handling are tested.

## Phase 9 — Production quality and release hardening
Work: improve visual quality, reusable asset library, multilingual narration/subtitles, performance, backup/recovery, security, documentation, and publishing handoff.

Exit criteria: a complete sample video meets agreed quality criteria; limitations are documented; human approval remains required before publication.

## Current status
The repository contains initial planning documents on the planning branch. No application code, Claude Skills, or animation engine has been implemented yet.
