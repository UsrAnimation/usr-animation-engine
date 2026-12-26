# Claude Web Integration Plan

Status: Research note v1
Last reviewed: 2026-12-26

## Purpose
Record the integration constraints for the project's intended operator: Claude on the web (claude.ai), not Claude Code.

This document is a planning note. Product availability and UI labels can change; verify them in the actual account before relying on a capability.

## Verified product concepts
- Claude custom Skills are reusable folders of instructions, scripts, and resources.
- Custom Skills can be packaged as ZIP files and uploaded through Claude's Skills/Plugins interface.
- Skills availability in Claude requires Code execution to be enabled for the account/workspace.
- Skills provide procedural knowledge; they do not by themselves grant access to an external animation engine.
- Claude supports custom remote MCP connectors. A remote MCP service must be reachable over the public internet from Anthropic's cloud infrastructure.

Official references:
- https://support.claude.com/en/articles/12512198-how-to-create-custom-skills
- https://support.claude.com/en/articles/12512180-use-skills-in-claude
- https://support.claude.com/en/articles/12512176-what-are-skills
- https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp

## Integration model
The intended web workflow has three separate pieces:

1. Repository source of truth
   - GitHub stores versioned Skill source, engine code, schemas, tests, and documentation.
   - GitHub does not automatically expose private or public repository code as callable tools to a Claude web conversation.

2. Claude Skills
   - The repository stores the authoritative Skill source.
   - A release/package process creates a ZIP in the format accepted by Claude.
   - The owner uploads the ZIP to Claude's account and enables it.
   - During development, Skills may be uploaded manually for testing; later packaging can be automated.

3. Remote engine connector
   - A hosted remote MCP service exposes a small, explicit set of safe engine operations.
   - Claude uses the connector to submit jobs, inspect status, and retrieve output references.
   - The service validates inputs, applies limits, authenticates requests, and never exposes arbitrary shell execution or secrets.
   - Rendering runs in a suitable worker environment, not assumed to run inside Claude chat or on the Android phone.

## Staged implementation
1. Verify that the user's Claude account exposes Skills and has Code execution enabled.
2. Build and validate the first documentation-only Skill in this repository.
3. Package and manually upload that Skill to Claude web; test that Claude follows it.
4. Build a small deterministic engine capability with automated tests.
5. Design the job API and remote MCP contract around actual engine operations.
6. Deploy a minimal secured remote connector and worker only after local/CI tests pass.
7. Connect Claude web and test a complete small sample production.

## Security and cost rules
- Never ask the owner to paste passwords, API keys, personal access tokens, or recovery codes into chat or repository files.
- Use least-privilege credentials and server-side secret storage for any future hosted connector.
- Do not expose arbitrary command execution through MCP.
- Require explicit owner approval before public publishing or any paid operation.
- Set job time, file-size, storage, and rendering limits.
- Keep the engine's deterministic core independent of Claude and MCP.

## Current unknowns to resolve
- Whether Code execution and Skills are enabled in the owner's Claude account.
- Which plan and workspace restrictions apply.
- Which hosting option can run a remote MCP endpoint and rendering worker within the owner's acceptable cost.
- How generated video artifacts will be stored and delivered reliably to an Android browser.

## Current status
No Claude Skill, MCP server, hosted worker, or engine code has been implemented yet. This note records the verified direction and the next checks.
