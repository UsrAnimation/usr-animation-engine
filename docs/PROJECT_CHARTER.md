# Project Charter

Status: Draft v2
Last reviewed: 2026-12-26

## Purpose
Usr Animation Engine is a long-term, reusable, Claude-driven system for producing narrated YouTube animations. The intended user workflow is prompt-driven: the owner describes the desired video to Claude, and Claude uses project-specific reusable skills and the animation engine to carry out the production workflow.

The project is not intended to provide a visual animation editor or require the owner to manually assemble scenes, place characters, animate timelines, or repeat technical production steps.

The initial visual direction is original 2D stickman-style characters placed in stylized, non-photorealistic 3D environments. Characters act through movement, expression, gesture, and interaction. They do not deliver spoken narration; narration is a separate audio layer.

## Product goals
- Build a maintainable production system from a documented foundation.
- Let Claude coordinate a repeatable production workflow from a natural-language brief.
- Create reusable Claude Skills that explain the production procedures, quality standards, and safe ways to operate the engine.
- Build a deterministic animation engine that performs the actual scene, character, environment, motion, audio, and rendering work.
- Reuse characters, rigs, motions, props, environments, cameras, and scene definitions across projects.
- Support short-form and long-form workflows, with a long-term target of videos up to 30 minutes.
- Support narration, sound effects, subtitles, and multiple language tracks over time.
- Keep the core engine testable, modular, provider-neutral, and maintainable.
- Keep the owner's recurring work focused on giving creative direction, reviewing results, and approving publication.

## Non-goals
- No visual animation editor or manual timeline/scene-building interface.
- No requirement for the owner to write code or manually assemble each episode.
- No assumption that Claude alone can render video without a real execution environment and engine.
- No automatic public publishing without an explicit human approval step.
- No copying another creator's characters or distinctive designs.
- No promise of unrestricted long-form rendering on an Android device.

## Product operating model
1. The owner gives Claude a video brief.
2. Claude loads and follows the relevant project Skills.
3. Claude researches and prepares a structured production plan.
4. Claude calls the engine and pipeline through documented tools or commands.
5. The engine validates structured inputs and performs deterministic production tasks.
6. Claude reviews diagnostics and outputs, then coordinates revisions.
7. The owner reviews the final video and approves publication.

Claude is the production orchestrator. Skills are reusable operating instructions. The engine is the software that performs animation and rendering. These responsibilities must remain distinct.

## Operating principles
1. Plan before implementation.
2. Make small, reviewable changes.
3. Keep reusable systems separate from example content.
4. Define and test interfaces between modules.
5. Record important technical decisions.
6. Preserve working versions and avoid destructive changes to the main branch.
7. Verify Android and cloud execution constraints rather than assume them.
8. Prefer free and open technologies where they meet requirements.
9. Treat performance, reliability, security, and maintainability as product requirements.
10. Do not move to the next milestone until its exit criteria are met.

## Initial technical direction
The engine is expected to use TypeScript and a browser-compatible rendering foundation, with Three.js considered for stylized 3D scenes and a custom 2D character system within the 3D world. Scene descriptions will use a versioned structured data format.

The repository will also contain Claude Skill definitions in a documented, reusable format. A separate integration layer must establish how the selected Claude environment reads Skills, accesses the repository, invokes engine operations, and receives artifacts. Exact integration and execution choices must be verified before implementation.

These are starting directions, not permission to add every dependency immediately. Each dependency must have a clear purpose and be recorded before it enters the codebase.

## Success criteria
- The owner can request a production in natural language without manually constructing scenes.
- Claude can follow versioned project Skills and invoke documented engine capabilities.
- The engine can validate inputs and run core production tasks independently of a specific AI provider.
- Assets and scene descriptions can be reused across productions.
- Production stages can be resumed after failure without losing source work.
- Preview and export limits are measured and documented.
- AI integrations can be changed without rewriting the core engine.
- The final output can be reviewed and approved before publication.

## Open questions
- Which Claude environment will execute project Skills and access the repository.
- Where engine jobs will run: Android browser, a hosted runner, or a hybrid model.
- What secure, least-privilege mechanism will connect Claude to the engine.
- Scene-description schema and versioning policy.
- Asset packaging and licensing policy.
- Rendering/export strategy and cost controls.
- Backup, recovery, and project migration strategy.
