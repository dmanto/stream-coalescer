# Contributing

## Setup

See the [Development](README.md#development) section of the README for install, build, test, and lint commands.

## Before opening a PR

- `pnpm check`, `pnpm lint`, `pnpm test` and `pnpm check:package` all pass. CI runs tests across Linux/macOS/Windows and Node 22/24/26 plus lint, type-check and the package check, and will block on any failing.
- New behavior gets a test. This project keeps 100% line coverage; a branch coverage gap is fine only when that branch is genuinely unreachable — say so in a comment if you leave one.
- Keep the change focused. If it touches the wire protocol or a config default, call that out explicitly in the PR description.

## Commit messages

Imperative, present-tense subject line ("Add X", not "Added X" or "Adds X"). If the *why* isn't obvious from the diff, put it in the body — that's more useful than restating what changed.

## Releasing

CI publishes to npm when a version tag is pushed, so nobody needs an npm token.

1. Set the new version in `package.json`, and add its `## [X.Y.Z] - YYYY-MM-DD` entry to `CHANGELOG.md`.
2. Get both into `main`, and wait for CI to pass.
3. Tag that commit and push the tag: `git tag vX.Y.Z && git push origin vX.Y.Z`.

The release workflow runs all checks again, publishes the package, and creates the GitHub release from the changelog entry. This relies on `release.yml` being set as a trusted publisher for the package on npmjs.com.

## Questions or bugs

Open an issue.

## Reporting a vulnerability

This is meant to run as an internal microservice on a trusted network (see the Security note in the README), not exposed to untrusted clients. If you find something that breaks that assumption, please use GitHub's private security advisory reporting instead of a public issue.
