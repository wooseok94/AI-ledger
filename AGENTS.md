# AI-ledger Agent Guidelines

## Attribution Rules (Required)

- Every Git commit created or modified by Gemini (Antigravity) MUST include the following Git trailer at the end of the commit message:
  `Co-authored-by: Gemini (Antigravity) <gemini-ai@users.noreply.github.com>`
- Direct edits committed by the user (`wooseok`) stay without the AI trailer so AI-generated work and human edits are transparently distinguishable in `git log` and GitHub history.
- Keep `README.md` changelog (`vX.Y.Z`) and `backend/build.gradle` version in sync when releasing new versions.
