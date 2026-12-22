# AI-ledger Agent Guidelines

## Attribution Rules (Required)

- Every Git commit created or modified by Gemini (Antigravity) MUST include the following Git trailer at the end of the commit message:
  `Co-authored-by: Gemini (Antigravity) <gemini-ai@users.noreply.github.com>`
- Direct edits committed by the user (`wooseok`) stay without the AI trailer so AI-generated work and human edits are transparently distinguishable in `git log` and GitHub history.

## Release & Documentation Sync Rules (Required)

Whenever releasing a new version (`vX.Y.Z`) of `AI-ledger`:
1. Keep versions synchronized across `backend/build.gradle`, `frontend/package.json`, and `README.md` (Changelog).
2. Update `docs/architecture.md` so the architecture, UX flow, data model, and API spec stay aligned with the latest version.
3. Publish a corresponding dev log post in `C:\Users\wooseok\.gemini\antigravity\scratch\wooseok94.github.io\src\content\blog\` following that repository's `AGENTS.md` rules (`createdBy: 'Gemini'`, no next-post teaser).
