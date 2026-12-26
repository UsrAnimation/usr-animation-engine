# Project Charter

Status: Draft v3
Last reviewed: 2026-12-26

## Purpose
Usr Animation Engine is a long-term, reusable, semi-automated system for producing narrated YouTube animations. The first priority is to build and verify the animation engine and its production pipeline as independent software. AI assistants, including Claude, are later operator integrations—not prerequisites for building or running the engine.

The product is not intended to provide a visual animation editor or require the owner to manually assemble scenes, place characters, animate timelines, or repeat technical production steps.

The initial visual direction is original 2D stickman-style characters placed in stylized, non-photorealistic 3D environments. Characters act through movement, expression, gesture, and interaction. They do not deliver spoken narration; narration is a separate audio layer.

## Product goals
- Build a maintainable, reusable animation engine and automated production pipeline.
- Convert structured production instructions into complete animated scenes without manual scene assembly.
- Create original 2D stickman characters in stylized, non-photorealistic 3D environments.
- Reuse characters, rigs, motions, props, environments, cameras, and scene definitions across projects.
- Support short-form and long-form workflows, with a long-term target of videos up to 30 minutes.
- Support narration, sound effects, subtitles, and multiple language tracks over time.
- Keep the core engine testable, modular, provider-neutral, and maintainable.
- Keep the owner's recurring work focused on creative direction, reviewing results, and approving publication.
- Integrate Claude Skills and remote control only after the engine and production pipeline have reached a stable, testable state.

## Non-goals
- No visual animation editor or manual timeline/scene-building interface.
- No requirement for the owner to write code or manually assemble each episode.
- No dependency on Claude or another AI provider for deterministic engine operation.
- No automatic public publishing without an explicit human approval step.
- No copying another creator's characters or distinctive designs.
- No promise of unrestricted long-form rendering on an Android device.

## Product operating model
### Development and verification
1. Build the software foundation and data contracts.
2. Implement and test the deterministic animation engine.
3. Implement character, environment, motion, camera, timeline, and audio capabilities.
4. Build a resumable production pipeline and video export.
5. Verify output quality, performance, reliability, and practical execution limits.
6. Only after these capabilities are stable, add an AI operator integration such as Claude Skills and a secure tool interface.

### Intended production workflow after completion
1. The owner gives an AI assistant a natural-language video brief.
2. The assistant follows the project's reusable production instructions.
3. The assistant prepares the production plan and structured scene data.
4. The engine validates the data and performs animation, audio assembly, and rendering.
5. The assistant reviews diagnostics and coordinates revisions.
6. The owner reviews the final video and explicitly approves publication.

## Operating principles
1. Build and verify the engine before integrating Claude.
2. Plan interfaces before implementing dependent modules.
3. Make small, reviewable changes.
4. Keep reusable systems separate from example content.
5. Define and test interfaces between modules.
6. Record important technical decisions.
7. Preserve working versions and avoid destructive changes to the main branch.
8. Verify Android and cloud execution constraints rather than assume them.
9. Prefer free and open technologies where they meet requirements.
10. Treat performance, reliability, security, and maintainability as product requirements.
11. Do not move to the next milestone until its exit criteria are met.

## Initial technical direction
Use TypeScript for the core software and a browser-compatible rendering foundation. Three.js is the leading candidate for stylized 3D scenes, with an original custom 2D character system inside the 3D world. Scene descriptions will use a versioned structured data format.

The engine must be independent of Claude. Exact rendering, packaging, and execution choices will be selected through small technical experiments and documented evidence before they become foundational dependencies. Do not add dependencies merely because they may be useful later.

## Success criteria
- A structured project can be validated and evaluated without Claude.
- A sample scene can render original 2D characters in a stylized 3D environment.
- Reusable assets and scene descriptions can be used across productions.
- Animation, timing, camera, and audio behavior are deterministic and testable.
- A production can run through a resumable pipeline and produce a reviewable video.
- Failed stages can resume without unnecessarily repeating completed work.
- Preview and export limits are measured and documented.
- An AI assistant can be integrated later without rewriting the core engine.
- Human review and approval remain required before public publishing.

## Deferred decisions
- Claude Skills packaging and account compatibility.
- Remote MCP or other AI-to-engine integration.
- Hosting provider, rendering worker, and artifact delivery.
- Final scene-description schema and migration policy.
- Asset packaging and licensing policy.
- Long-form rendering strategy and cost controls.
- Backup, recovery, and project migration strategy.
