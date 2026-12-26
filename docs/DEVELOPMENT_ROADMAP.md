# Development Roadmap

Status: Working roadmap v4
Last reviewed: 2026-12-26

Milestones are quality gates, not calendar promises. The engine is built and verified before Claude integration work begins. This roadmap describes intended work and distinguishes implemented foundations from production-ready capabilities.

## Phase 0 — Repository and engineering foundation
Work:
- Maintain a TypeScript workspace, strict type checking, automated tests, and continuous integration.
- Keep public module boundaries and the provider-neutral core stable.
- Document reproducible development and browser-test workflows.

Exit criteria:
- Dependency installation, TypeScript build, and unit tests are reproducible.
- GitHub Actions runs on the active development branches.
- The repository has a clear, maintainable structure.

## Phase 1 — Domain contracts and deterministic core
Work:
- Evolve versioned project, asset, scene, transform, camera, and timeline contracts.
- Add schema validation, stable IDs, defaults, and migration rules as requirements become concrete.
- Keep contracts independent of Claude, UI, and renderer providers.

Exit criteria:
- Valid sample data parses and validates.
- Invalid data fails with useful, actionable errors.
- The same scene and timestamp produce the same evaluated state.

## Phase 2 — Production 2.5D visual engine
Work:
- Keep the custom WebGL2 renderer as a low-level rendering experiment and verified browser baseline.
- Add a production 3D rendering layer (Three.js is the current candidate) behind an adapter that consumes the existing scene and camera contracts.
- Implement stylized 3D environments, geometry, materials, lighting, shadows, and resource lifecycle.
- Establish the original 2D character rendering approach inside the 3D scene.

Exit criteria:
- An automated browser test renders a recognizable stylized 3D environment and placeholder character.
- Scene transforms and camera framing affect the rendered result.
- Performance, memory, and execution limits are recorded.

## Phase 3 — 2D characters and reusable assets
Work:
- Implement original flat 2D character definitions, body parts, rig/pose model, expressions, and appearance variants.
- Integrate characters into the 3D environment using a documented plane, billboard, or rig strategy.
- Implement reusable props, environment modules, and asset manifests.

Exit criteria:
- Character and asset definitions are data-driven and reusable.
- Multiple character poses and expressions render consistently in sample scenes.

## Phase 4 — Motion, behavior, camera, and staging
Work:
- Implement reusable motion clips, blending, transitions, and deterministic time evaluation.
- Implement nonverbal character behavior, reactions, interactions, and interruption handling.
- Implement camera framing, movement, focus targets, and composition presets.

Exit criteria:
- Characters can perform nonverbal actions and interact with props and environments.
- Given the same inputs and time, motion evaluation is repeatable.

## Phase 5 — AI-assisted story and storyboard production
Work:
- Define structured inputs and outputs for topic research, premise, script, storyboard, scene breakdown, camera direction, and asset requests.
- Keep the narrator as a separate audio layer; characters do not need to speak narration.
- Use Claude Skills as reusable instructions, not as a substitute for the rendering engine.

Exit criteria:
- Approved creative documents can be converted into validated production data.
- Core engine remains usable without Claude.

## Phase 6 — Audio and production automation
Work:
- Implement narration, sound effects, music, subtitles, mixing, and synchronization.
- Implement resumable production jobs, progress, logs, cancellation, retries, and artifact packaging.
- Use GitHub Actions for tests and short preview jobs; measure limits before relying on hosted runners for long renders.

Exit criteria:
- A sample project can run from validated scene data to a reviewable video artifact.
- Failed stages resume safely and audio stays synchronized.

## Phase 7 — Shorts and regular video export
Work:
- Support vertical 9:16 and horizontal 16:9 composition and export profiles.
- Implement preview rendering, chunked long-form rendering, and output validation.
- Test actual resource use and practical execution targets.

Exit criteria:
- Representative vertical and horizontal sample videos are generated and reviewable.
- Export limits, resource use, and hosting needs are documented.

## Phase 8 — Quality and production readiness
Work:
- Build automated visual and audio quality checks.
- Improve performance, memory handling, deterministic output, diagnostics, backup, and recovery.
- Produce representative short and longer sample videos.

Exit criteria:
- Representative outputs meet documented quality criteria.
- Critical pipeline stages have automated tests and clear failure recovery.

## Phase 9 — Repeatable episodes and Claude integration
Work:
- Package reusable Skills for research, script, storyboard, scene-data generation, engine operation, quality review, and revision.
- Verify the current Claude web capabilities and supported integration path at implementation time.
- Add a secure, least-privilege integration layer for job creation, status, logs, and artifact retrieval.
- Expand reusable character, environment, prop, and motion libraries.

Exit criteria:
- A natural-language brief can drive a controlled sample production through the intended workflow.
- Claude can only invoke documented and authorized operations.
- The engine remains independently usable and maintainable.

## Current implementation status

Verified foundations already present in the TypeScript branch:
- Versioned project data validation and JSON serialization.
- Vector and transform mathematics, hierarchical Scene Graph, and world-matrix evaluation.
- Perspective camera mathematics and camera timeline sampling.
- A minimal WebGL2 renderer for colored triangle meshes.
- Unit tests for the domain, math, timeline, Scene Graph, camera, and renderer.
- A Playwright/Chromium browser test that checks WebGL2 context creation and visible rendered pixels.

Important boundary:
- The WebGL2 renderer is a real, minimal triangle renderer; it is not yet a production 2.5D renderer.
- The existing browser test proves browser rasterization of a triangle, not a stylized 3D environment, character system, lighting, or shadows.
- A separate Python/FFmpeg prototype is not yet integrated with the TypeScript engine.
- 2D character rigs, production 3D environments, character motion, audio, subtitles, full video export integration, and automated quality review remain future work.

Next implementation focus: consolidate and verify the existing TypeScript foundation, then build the production 3D rendering layer without replacing the tested Scene Graph and camera contracts.
