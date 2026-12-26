# Development Roadmap

Status: Draft v3
Last reviewed: 2026-12-26

Milestones are gates, not calendar promises. The engine is built and verified before any Claude integration work begins.

## Phase 0 — Repository and engineering foundation
Work:
- Establish a TypeScript workspace and clear package boundaries.
- Configure strict type checking, formatting, linting, automated tests, and continuous integration.
- Add a minimal runnable example and document the supported development workflow.
- Keep the first change set deliberately small; do not install the entire future stack at once.

Exit criteria:
- Reproducible dependency installation and build.
- Automated checks run successfully.
- The repository has a clear, maintainable structure.

## Phase 1 — Domain contracts and project model
Work:
- Define versioned project, asset, character, environment, scene, timeline, and render-job data models.
- Add schema validation, stable IDs, defaults, and migration rules.
- Create small example project data and invalid-input tests.

Exit criteria:
- Valid sample data parses and validates.
- Invalid data fails with useful, actionable errors.
- Contracts do not depend on Claude, a UI, or a specific renderer.

## Phase 2 — Deterministic animation core
Work:
- Implement project loading and asset references.
- Implement scene graph and deterministic time evaluation.
- Define transform, pose, animation-clip, event, and timeline primitives.
- Test core behavior without requiring a graphical editor or Claude.

Exit criteria:
- The same project and timestamp produce the same evaluated scene state.
- Core tests run in a normal automated environment.

## Phase 3 — Visual rendering foundation
Work:
- Run a small renderer feasibility experiment before committing to a full rendering architecture.
- Verify a browser-compatible 3D renderer and choose the rendering target based on actual results.
- Implement stylized 3D environment, camera, lighting, materials, and resource lifecycle.
- Establish the original 2D character rendering approach inside the 3D scene.

Exit criteria:
- An automated sample renders a simple stylized environment and a placeholder character on a verified target.
- Performance and memory constraints are recorded.
- Rendering resources are correctly released.

## Phase 4 — Character and reusable asset systems
Work:
- Implement original stickman character definitions, body parts, rig/pose model, expressions, and appearance variants.
- Implement reusable props, environment modules, and asset manifests.
- Keep visual identity original rather than copying another creator's exact designs.

Exit criteria:
- Character and asset definitions are data-driven and reusable.
- Multiple character poses and expressions render consistently in sample scenes.

## Phase 5 — Motion, behavior, camera, and staging
Work:
- Implement reusable motion clips and blending/transitions.
- Implement contextual behavior rules, reactions, interactions, and interruption handling.
- Implement camera framing, movement, focus targets, and composition presets.

Exit criteria:
- Characters can perform nonverbal actions and interact with props and environments.
- Given the same inputs and time, motion evaluation is repeatable.

## Phase 6 — Timeline, narration, and audio
Work:
- Implement timeline tracks, narration, sound effects, music, subtitles, and language-track alignment.
- Implement audio mixing and synchronization with rendered scenes.
- Keep character performance separate from narrator speech.

Exit criteria:
- Audio and visual timelines remain synchronized in test projects.
- Audio assets and language tracks are reusable and validated.

## Phase 7 — Automated production pipeline and export
Work:
- Implement production stages, job state, progress, logs, cancellation, retries, and resumability.
- Implement preview rendering, chunked long-form rendering, artifact packaging, and output validation.
- Test practical execution targets; do not assume an Android phone can render long videos locally.

Exit criteria:
- A sample project can run from validated scene data to a reviewable video artifact.
- Failed stages resume safely.
- Export limits, resource use, and likely hosting needs are measured.

## Phase 8 — Quality, reliability, and production readiness
Work:
- Build automated visual and audio quality checks.
- Improve performance, memory handling, deterministic output, diagnostics, backup, and recovery.
- Produce representative short and longer sample videos.
- Document operational limits and known issues.

Exit criteria:
- Representative outputs meet the project's quality criteria.
- Critical pipeline stages have automated tests and clear failure recovery.
- The engine is stable enough to be operated by an external controller.

## Phase 9 — Claude integration and reusable Skills
Work:
- Verify the current Claude web capabilities and supported integration path at implementation time.
- Package reusable Skills that explain research, script, storyboard, scene-data generation, engine operation, quality review, and revision.
- Add a secure, least-privilege integration layer for job creation, status, logs, and artifact retrieval.
- Test the engine independently to ensure the integration has not coupled Claude into the core.

Exit criteria:
- A natural-language brief can drive a controlled sample production through Claude.
- Claude can only invoke documented and authorized operations.
- Core engine remains usable without Claude.

## Phase 10 — Release and expansion
Work:
- Expand reusable character, environment, prop, and motion libraries.
- Improve multilingual narration, subtitles, and audio tracks.
- Establish publishing handoff, release versioning, and long-term maintenance.

Exit criteria:
- A complete sample video can be produced through the intended workflow and reviewed by the owner.
- Limitations, operating costs, recovery, and maintenance procedures are documented.

## Current status
The repository currently contains planning documents on a dedicated planning branch. No production engine code has been implemented yet. The next implementation task is Phase 0: establish a minimal, testable TypeScript foundation after the technical design is sufficiently clear.
