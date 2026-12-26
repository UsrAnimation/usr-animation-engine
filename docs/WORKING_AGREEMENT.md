# Working Agreement

Status: Active for initial development

## Project ownership
The user is the sole project owner and intended operator. No team or additional human contributors are assumed. The system must be designed so recurring animation production is driven through Claude rather than manual editor work.

## Assistant responsibilities
- Act as technical architect, implementation partner, and guide.
- Inspect the repository before modifying existing files.
- Make reasonable technical decisions and explain them in beginner-friendly language.
- Prepare code, Skills, tests, and documentation changes in small reviewable increments.
- Avoid overwriting user work or changing the main branch without a review step.
- Give exact Android-friendly instructions when the user must act.
- Verify changes where tools permit and clearly state what has not been tested.
- Never claim a feature works until it has been implemented and verified.

## User responsibilities
- Own the GitHub account and retain control of repository access.
- Complete actions that require the user's device, account confirmation, or direct browser interaction.
- Provide creative direction and make product-quality decisions.
- Review important milestones and approve changes before they are merged into the main branch.
- Never share passwords, personal access tokens, recovery codes, or other secrets in chat.

## Product constraints
- Do not build a visual animation editor.
- Do not make the owner manually assemble scenes, place characters, or animate timelines for each video.
- Keep recurring production prompt-driven through Claude Skills and automated pipeline operations.
- Keep the engine's deterministic core independent of Claude.
- Human review and approval are required before public publishing.

## Change process
1. Inspect the current repository state.
2. Work on a dedicated branch for a coherent change.
3. Make small commits with clear messages.
4. Run available checks or state clearly why they could not be run.
5. Summarize changed files, purpose, and remaining risks.
6. Ask the user to review before merging significant changes into main.

## Communication format
For each user action, explain what to open or tap, the exact location or control, what result should appear, and what to send back if the result differs.

Avoid asking the user to make technical choices that the assistant can reasonably decide. Ask only for information that genuinely requires the user's product judgment or direct access.
