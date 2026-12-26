# System Blueprint

Status: Draft v2
Last reviewed: 2026-12-26

This document describes intended responsibilities and boundaries. It is a planning blueprint, not a claim that these modules have already been implemented.

## 1. Product operating workflow
1. The owner gives Claude a natural-language video brief.
2. Claude selects and follows the relevant project Skills.
3. Claude researches the topic and prepares a production brief, script, and storyboard.
4. Claude converts approved planning outputs into structured scene and timeline data.
5. The engine validates those inputs.
6. The engine assembles characters, environments, props, cameras, motion, and audio.
7. The rendering pipeline produces preview and final video artifacts.
8. Claude inspects available reports and coordinates corrections.
9. The owner reviews the final result and explicitly approves publication.

No visual animation editor is part of this product. Scene data is generated and operated through Claude and automated pipeline interfaces, not manually assembled in an editor.

## 2. Three distinct responsibilities

### Claude Skills
Skills are reusable instructions stored in the repository. They teach Claude the project's workflow, visual standards, file contracts, engine commands, validation steps, and quality checks. A Skill does not itself render a video.

Skills should be small, focused, versioned, documented, and reusable. They must explain required inputs, expected outputs, allowed tools, failure handling, and when human approval is required. The exact Skill file format and loading mechanism must match the selected Claude environment and be verified before integration.

### Animation engine
The engine is deterministic software. It owns data contracts, validation, asset loading, scene evaluation, character rendering, environment rendering, motion, camera, timeline, audio synchronization, and rendering operations. It must not depend on Claude being present to evaluate a valid project or run its deterministic core.

### Claude integration and job orchestration
This layer connects Claude to repository Skills and documented engine capabilities. It handles job creation, status, logs, artifact references, validation feedback, and safe retries. It must use explicit permissions and must not expose credentials in prompts, logs, or generated files.

## 3. Proposed repository areas
- `skills/`: reusable Claude Skill definitions and supporting references.
- `packages/contracts/`: versioned schemas and shared domain contracts.
- `packages/engine/`: deterministic animation and scene engine.
- `packages/renderer/`: rendering adapters and lifecycle management.
- `packages/assets/`: asset manifests, loaders, and reusable asset metadata.
- `packages/pipeline/`: production stages, job state, orchestration interfaces, and artifact manifests.
- `packages/claude-adapter/`: provider-specific integration boundary, added only after its environment and security model are verified.
- `examples/`: small test projects and reference scenes.
- `tests/`: unit, contract, integration, and regression tests.
- `docs/`: architecture, operating procedures, decisions, and user guidance.

This is a proposed structure. Create folders only when a real implementation or tracked document needs them.

## 4. Engine system areas

### Project and asset data
Owns project metadata, stable IDs, asset catalogues, reusable character definitions, environments, props, audio, and portable project persistence.

### Scene data and validation
Owns versioned scene descriptions, parsing, validation, defaults, and migrations. Invalid or unsafe data must be rejected before rendering.

### Character system
Owns original 2D character definitions, body parts, rig configuration, expressions, clothing/accessory slots, pose representation, and character animation controls.

### Environment and prop system
Owns stylized non-photorealistic 3D environments, reusable props, materials, lighting presets, and spatial placement.

### Motion and behavior system
Owns reusable motion clips, contextual behavior rules, transitions, interruption rules, and deterministic time-based evaluation. Character actions are visual performances, not spoken narration.

### Camera and staging system
Owns camera rigs, framing, movement, focus targets, and composition presets.

### Timeline and audio system
Owns timing, narration, sound effects, music, subtitles, and multiple language tracks. Narration remains a separate audio layer.

### Preview and rendering system
Owns deterministic frame evaluation, preview quality, export orchestration, chunking, progress, cancellation, and output validation. Execution location and long-render strategy must be established through tests; do not assume Android can render every long video locally.

## 5. Production pipeline
The pipeline should represent each stage as a resumable job with explicit inputs, outputs, status, logs, and validation:
- brief and topic research
- script and narration preparation
- storyboard and scene breakdown
- asset selection or generation
- scene-data generation and validation
- animation and audio assembly
- preview rendering
- quality review and revision
- final rendering and artifact packaging
- human approval for publication

A failed stage should be retryable without unnecessarily repeating completed stages.

## 6. Dependency direction
- Domain contracts and core rules are independent of Claude and the user interface.
- Validation depends on domain contracts, not on rendering.
- Character, motion, environment, and camera systems consume validated scene data through explicit interfaces.
- Rendering consumes prepared scene and timeline data.
- Pipeline orchestration invokes engine capabilities through documented interfaces.
- Claude Skills describe how to use the pipeline; the Claude adapter translates authorized requests into pipeline operations.
- AI-generated data passes through the same validation boundary as all other inputs.

Avoid circular dependencies and arbitrary executable code in scene files.

## 7. Reliability, security, and Android constraints
- Validate imported and generated data.
- Version persistent formats and Skill contracts.
- Provide clear errors, logs, progress, cancellation, and recovery paths.
- Make jobs resumable and artifacts traceable.
- Keep credentials outside source code, prompts, and logs.
- Use least-privilege access for repository and execution tools.
- Measure browser, memory, GPU, thermal, and hosted-runner limits.
- Avoid loading an entire long production into memory when possible.
- Do not promise a 30-minute export until tested on the actual execution target.

## 8. Technical decision policy
A significant technology or architecture choice should be recorded in `docs/decisions/` with context, options, chosen option, trade-offs, consequences, date, and status. Initial choices remain revisable through documented decisions.
