# System Blueprint

Status: Draft v1  
Last reviewed: 2026-12-26

This document describes intended responsibilities and boundaries. It is a planning blueprint, not a claim that these modules have already been implemented.

## 1. High-level workflow
1. Project setup and reusable asset selection.
2. Story and narration preparation.
3. Storyboard and scene planning.
4. Scene-description validation.
5. Character, environment, prop, camera, and motion assembly.
6. Timeline and audio synchronization.
7. Preview and review.
8. Export and quality checks.
9. Human approval and publishing.

The engine should make these stages repeatable while keeping human review in control.

## 2. Proposed system areas

### Application shell
Owns navigation, project screens, settings, editor layout, and user feedback. It should not contain animation rules.

### Project and asset management
Owns project metadata, asset catalogues, reusable character definitions, environments, props, audio, and project persistence.

### Scene data and validation
Owns the versioned scene-description contract, parsing, validation, defaults, and migration rules. Invalid scene data should produce understandable errors before rendering.

### Character system
Owns character definitions, 2D body parts, rig configuration, expressions, clothing and accessory slots, pose representation, and character-level animation controls.

### Environment and prop system
Owns stylized 3D environments, reusable props, materials, lighting presets, and spatial placement.

### Motion and behavior system
Owns reusable motion clips and higher-level contextual behaviors. It coordinates transitions and interruption rules; it does not own story text or narration.

### Camera and staging system
Owns camera rigs, framing, movement, focus targets, and scene composition.

### Timeline and audio system
Owns tracks, timing, narration, sound effects, music, subtitles, and synchronization. Character dialogue is not the narration mechanism.

### Preview and rendering system
Owns deterministic frame evaluation, preview quality, export orchestration, progress, cancellation, and output validation. Device capability must be measured. Long renders may require chunking or an optional remote worker; this remains an open design decision.

### Automation and AI adapters
Will eventually translate approved prompts, scripts, or storyboards into validated project and scene data. AI providers must be replaceable and must not become a dependency of the core runtime.

## 3. Dependency direction
- Domain models and core rules are independent of the user interface.
- Scene validation depends on domain contracts, not on rendering.
- Character, motion, environment, and camera systems consume validated scene data through explicit interfaces.
- The editor uses application-facing services and does not directly mutate low-level renderer internals.
- Rendering consumes prepared scene and timeline data.
- AI adapters produce or modify data through the same validation boundary as other inputs.

Avoid circular dependencies. Shared types should live in deliberate contract or domain packages, not in a miscellaneous catch-all folder.

## 4. Data ownership
Each system area must have a clear owner for its data. A feature must not silently write into another module's internal state. Cross-module communication should use documented interfaces or events.

Project files should be portable where practical. Binary assets and metadata need a clear relationship, stable identifiers, and integrity checks.

## 5. Reliability requirements
- Validate imported and generated data.
- Version persistent formats.
- Provide clear errors and recovery paths.
- Keep autosave and backup behavior separate from rendering.
- Make long-running tasks cancellable and report progress.
- Avoid losing a project when a preview or export fails.
- Keep logs useful without exposing secrets or private content.

## 6. Performance and Android constraints
Complex 3D scenes and long exports can exceed mobile memory, thermal, and browser limits. The system must use adaptive preview quality, load assets on demand, dispose of unused GPU resources, avoid loading an entire long production into memory when possible, test supported browser APIs at runtime, and document export limits and fallbacks.

No specific 30-minute export guarantee is made until real-device tests establish it.

## 7. Scene-description principles
The scene format should be versioned, declarative rather than executable, validated against a schema, stable and readable, independent of a particular AI provider, able to reference reusable assets by stable IDs, and explicit about timing, transforms, camera, actions, and audio cues.

Do not execute arbitrary code embedded in scene files.

## 8. Technical decision policy
A significant technology or architecture choice should be recorded in docs/decisions/ with context and problem, options considered, chosen option, trade-offs, consequences, date, and status.

Initial choices remain revisable through documented decisions rather than informal changes.
