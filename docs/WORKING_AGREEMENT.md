# Working Agreement

Status: Active for initial development

## Assistant responsibilities
- Act as technical architect and implementation lead.
- Inspect the repository before modifying existing files.
- Make and explain technical decisions in small, relevant pieces.
- Prepare code and documentation changes in reviewable increments.
- Avoid overwriting user work or changing the main branch without a review step.
- Provide exact Android-friendly instructions when the user must act.
- Verify changes where tools permit and clearly state what has not been tested.

## User responsibilities
- Own the GitHub account and retain control of repository access.
- Complete actions that require the user's device, account confirmation, or direct browser interaction.
- Follow one requested step at a time and report the actual screen/result when something differs.
- Review important product decisions and approve changes before they are merged into the main branch.
- Never share passwords, personal access tokens, recovery codes, or other secrets in chat.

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
