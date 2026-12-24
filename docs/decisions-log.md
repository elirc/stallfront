# Decisions log

Smaller calls that did not need an [ADR](adr/README.md). Newest last. If one turns out
to be wrong, add a new entry and leave the old one in place.

| # | Decision | Why | Status |
| --- | --- | --- | --- |
| D1 | Pin TypeScript to 5.9.3 | ts-jest and typescript-eslint reject TypeScript 7 | accepted |
| D2 | Pin `prisma` and `@prisma/client` to 7.10.1 | `prisma@latest` is 8.x but its client is still 7.x, so the default install does not match | accepted |
| D3 | React Router 7 instead of 8 | Version 8 needs Node 22.22 or later | accepted |
| D4 | Rebase merges only | Squashing on GitHub replaces the commit author with the account that opened the PR, and `git blame` would lose the engineer | accepted |
| D5 | Commit author dates follow the simulated sprint calendar | `git log` and `git blame` then read as a project with history. GitHub's own timestamps stay real | accepted |
| D6 | CI proves that Compose works from a clean clone, on every PR | The build machine has no Docker. GitHub's runners do | accepted |
| D7 | Non-default local ports | 5432, 6379 and 3000 are usually taken on a developer's machine | accepted |
| D8 | Uploaded images go to a local volume behind a storage interface | A cloud emulator would add a container and teach little | accepted |
| D9 | No fake `@handles` in `CODEOWNERS` | They would be invalid, or would point at real strangers | accepted |
| D10 | NestJS 11 instead of 12 | Version 12 ships only ES modules, and Jest supports those only behind an experimental Node flag | accepted |
| D11 | `main` requires a PR and passing CI, with the required approval count at 0 during the team build and back to 1 at handover | Every PR is opened from one GitHub account, and GitHub does not let an account approve its own PR. Each PR still gets a written review from a different engineer before it is merged | accepted |
