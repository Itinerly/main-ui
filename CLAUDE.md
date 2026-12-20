@AGENTS.md

# Itinerly UI

## Branching and releases

- Branch off `dev` and open PRs against `dev`, not `main`. Squash-merging them is fine.
- `dev` deploys to the dev environment (https://itinerly-dev.vercel.app). Every PR gets a Vercel preview that
  uses the dev env vars.
- A release is a `dev` -> `main` PR merged with a **merge commit**, never squash or rebase. Squashing makes the
  two branches diverge, so later releases conflict. `main` is production.
- Never push directly to `main`.
- Enforced by a GitHub ruleset on `main`: changes need a PR, and only merge commits are allowed. `dev` has no
  rules.
