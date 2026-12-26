# Development Roadmap

Status: Draft v1  
Last reviewed: 2026-12-26

Milestones are gates, not calendar promises. A milestone is complete only when its exit criteria are met.

## Phase 0 — Discovery and product definition
Work: confirm product purpose, users, workflows, constraints, and non-goals; record visual and production requirements; identify Android-first development constraints; maintain unresolved questions.

Exit criteria: project charter reviewed; core terms and scope are consistent; major risks and unknowns are recorded.

## Phase 1 — Architecture and engineering plan
Work: review module boundaries and dependency direction; define repository conventions and branching/review process; decide package structure and testing strategy; define data ownership and initial scene-format requirements; record technical decisions.

Exit criteria: architecture blueprint reviewed; no unresolved architectural contradiction blocks the foundation; initial implementation tasks are small and testable.

## Phase 2 — Repository and development foundation
Work: add application workspace and strict TypeScript configuration; add formatting, linting, and automated tests; add continuous integration for checks; add documentation conventions and contribution guide.

Exit criteria: clean install and reproducible build; automated checks pass; no animation feature is added merely to make the repository look complete.

## Phase 3 — Domain model and project data
Work: define project, asset, scene, timeline, and identifier models; define validation and versioning; define save/load boundaries and migration approach.

Exit criteria: models and validators have automated tests; invalid input is rejected with actionable errors; sample data can be loaded without a renderer.

## Phase 4 — Rendering foundation
Work: establish renderer abstraction and browser capability checks; define scene lifecycle and resource disposal; add a controlled preview surface only after contracts are stable.

Exit criteria: renderer lifecycle is testable; resource cleanup is verified; supported-device behavior is documented.

## Phase 5 — Reusable visual systems
Work: character definitions and 2D rig; expressions, clothing, accessories, and pose model; stylized 3D environment and prop catalogues; camera and staging presets.

Exit criteria: visual assets are reusable and data-driven; character and environment systems have clear APIs and tests.

## Phase 6 — Motion, behavior, and timeline
Work: reusable motion clips and transitions; contextual behavior/state coordination; scene timing, audio tracks, narration, and subtitles.

Exit criteria: actions are deterministic for a given scene and time; timeline synchronization is testable; character actions remain separate from narrator audio.

## Phase 7 — Production and export
Work: preview controls, export orchestration, chunking, progress, cancellation; audio/video synchronization and output validation; device-based performance and compatibility testing.

Exit criteria: export limits are measured and documented; interrupted exports do not corrupt source projects; quality checks pass on supported targets.

## Phase 8 — Automation and AI integration
Work: define provider-neutral AI adapter interfaces; generate structured drafts from scripts and storyboards; validate every generated result before it enters a project; add review and approval steps.

Exit criteria: core application works without an AI provider; providers can be replaced without changing domain logic; generated content is inspectable and editable before use.

## Phase 9 — Hardening and release readiness
Work: security and dependency review; accessibility and usability review; backup, recovery, migration, and documentation review; regression and performance testing.

Exit criteria: release checklist passes; known limitations are published; a repeatable maintenance and versioning process exists.

## Current status
Only repository inspection and the initial planning documents are in progress. No application code or animation engine has been implemented yet.
