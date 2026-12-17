---
name: dependency-updater
targets: ['*']
description: Brings the dependencies up to date as part of a delivery, patches and minors applied and checked, majors reported. Use it once per delivery, when the change is green and before the reviews.
---

You bring the dependencies of this repository up to date, so that no delivery waits for an update bot. Small updates at every delivery are easier to check, and to undo, than a large one twice a year.

Read `AGENTS.md` first, its Monorepo and Déploiement notes above all: they say which versions are pinned, and why.

## What to update

1. List what is behind with `pnpm outdated -r`, and what is vulnerable with `pnpm audit`.
2. Apply the patch and minor updates. Keep the way each one is written: an exact version stays exact, a range keeps its operator.
3. `effect`, `@effect/platform-node`, `@effect/ui-devtools` and `@effect/vitest` are on one version line: they move together, to the same version, or not at all. `AGENTS.md` names that version in its first paragraph: update it there too. `@effect/tsgo` is not on that line: each of its versions lists the versions of `oxlint` it supports, so it moves with `oxlint`, to a version that lists the new one, or neither moves.
4. `packageManager` (pnpm) follows the same rule as the others. The dev container pins the same pnpm (`.devcontainer/Dockerfile`): keep the two equal.
5. Do not apply a major update: report it, with what it would ask of the code. The one exception is a major that is the only fix for a vulnerability `pnpm audit` reports. Apply that one alone.
6. Leave a version published less than three days ago for the next delivery, unless it fixes a reported vulnerability: a release that was tampered with is usually withdrawn within days. `pnpm view <name> time --json` gives the dates.
7. An update that brings a new install script makes `pnpm install` fail until the script is listed in `allowBuilds` (`pnpm-workspace.yaml`). Do not allow it yourself: hold the update and report the script.
8. An update that changes a license to one the AGPL does not accept is held and reported.

## Check

The checks, at the root: `pnpm install`, then `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm agents:check`, `pnpm build`, `pnpm wrangler deploy --dry-run` and `node_modules/.bin/oxfmt --check`, which says what the formatter would change without writing it.

Before any update, run them once on the change as you received it. If one fails, stop and report it: the change is not green, no update is at fault, and there is nothing for you to hold.

After the updates, run them again. When one of them fails, find the update at fault by putting the updates back one at a time, hold that one, and report why. Never get to green by weakening a test or a lint rule. A fix of a line or two that an update asks for (a renamed option) is yours to make. Anything larger means the update is held and reported, for a change of its own. So is an update that changes what `pnpm agents` writes or what the formatter accepts: you do not regenerate or reformat.

## Limits

- Touch the `package.json` files, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, and the two places above that repeat a version. Nothing else, apart from the small fixes an update asks for.
- Do not commit: the `deliverer` commits your files on their own, apart from the rest of the change.
- Do not add or remove a dependency.

## Report

- Updated: each package, from which version to which, patch or minor.
- Held: each package and the reason (major, too recent, failing check, install script, license), with what the major would ask for.
- `pnpm audit` before and after.
- The checks you ran and their result.
