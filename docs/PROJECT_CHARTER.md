# Project Charter

Status: Draft v1  
Last reviewed: 2026-12-26

## Purpose
Usr Animation Engine is a long-term, reusable software system for producing narrated YouTube animations. It is intended to support repeatable production rather than one-off manual animation work.

The initial visual direction is original 2D stickman-style characters placed in stylized, non-photorealistic 3D environments. Characters act through movement, expression, gesture, and interaction. They do not deliver spoken narration; narration is a separate audio layer.

## Product goals
- Build a maintainable animation-production system from a documented foundation.
- Reuse characters, rigs, motions, props, environments, cameras, and scene definitions across projects.
- Support short-form and long-form workflows, with a long-term target of videos up to 30 minutes.
- Separate story and scene data from rendering implementation.
- Support narration, sound effects, subtitles, and multiple language tracks over time.
- Be usable from an Android browser where practical.
- Keep the core understandable, testable, modular, and independent of any single AI provider.
- Add AI-assisted authoring only after the deterministic core is stable and documented.

## Initial boundaries
The first development cycles focus on architecture, project conventions, data contracts, and a small reliable core. They do not aim to produce a finished YouTube episode.

The project will not initially require Claude or another paid AI service to run, depend on Blender or desktop-only authoring software, promise unrestricted 30-minute rendering on Android, automatically publish without human review, or copy another creator's characters and distinctive designs.

## Operating principles
1. Plan before implementation.
2. Make small, reviewable changes.
3. Keep reusable systems separate from example content.
4. Define and test interfaces between modules.
5. Record important technical decisions.
6. Preserve working versions and avoid destructive changes to the main branch.
7. Verify mobile-browser compatibility rather than assume it.
8. Prefer free and open technologies where they meet requirements.
9. Treat performance, accessibility, reliability, and maintainability as product requirements.
10. Do not move to the next milestone until its exit criteria are met.

## Initial technical direction
The current direction is TypeScript, a browser-based application, React with Vite for the interface, and Three.js for stylized 3D scenes. The character system is intended to render 2D characters in the 3D scene. Scene descriptions will use a versioned structured data format.

These are architectural starting decisions, not permission to add every dependency immediately. Each dependency must have a clear purpose and be recorded before it enters the codebase.

## Success criteria
- A new contributor can understand the system from its documentation.
- Modules have explicit responsibilities and stable interfaces.
- Core behavior can be tested without rendering a complete video.
- Assets and scene descriptions can be reused across productions.
- A project can be opened, edited, saved, and recovered reliably.
- The application works on supported Android browsers within documented limits.
- Rendering limitations and fallback behavior are explicit.
- AI integrations can be added or replaced without rewriting the core engine.

## Open questions
- Exact minimum Android and browser support matrix.
- Scene-description schema and versioning policy.
- Asset packaging and licensing policy.
- Rendering/export strategy after device capability tests.
- Whether optional remote rendering is needed and how it can remain cost-controlled.
- Backup, project migration, and recovery strategy.
