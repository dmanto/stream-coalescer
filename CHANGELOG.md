# Changelog

All notable changes to this project will be documented in this file.

## [0.4.0] - 2026-12-31

### Added

- `GET /status` tells clients that use several servers whether this one is available (`200` or `503`). It can depend on a file and its contents, with the new `readyFile` and `readyPattern` config options. WebSocket connections are not affected.

## [0.3.1] - 2026-12-30

### Fixed

- The `stream-coalescer` command now starts when installed with npm. It exited silently without starting the server, because npm runs it through a symlink.

## [0.3.0] - 2026-12-30

### Changed

- Upgraded `@mojojs/core` to 6.1. Incoming WebSocket messages are now capped at 256 KiB by default (larger ones close the connection with status `1009`).
- Minimum Node.js version raised from 22 to 22.19.
- No build step for development: tests and `pnpm run dev` run `src/*.ts` directly with Node type stripping; `tsc` is only used for type checking (`pnpm check`) and to compile `lib/` on pack/publish.
- Tests are now written in TypeScript and type-checked along with `src/`; `node --test` picks up `test/*.ts` through its default file patterns.

### Fixed

- `config.json` is now read from the working directory, as documented. An installed `stream-coalescer` looked for it inside `node_modules`, so it always ran with the default timers.

## [0.2.0] - 2026-09-23

### Added

- `maxAgeMs`, `endMaxTimeMs`, and `connectionMaxDurationMs` config options (via `config.json`), each with a sane default — resource-level and per-connection timeouts.
- `END_TIMEOUT` error: forced if a resource never reaches a terminal state within `endMaxTimeMs`.
- `CONNECTION_TIMEOUT` error: a single connection is closed if it exceeds `connectionMaxDurationMs`, without affecting the rest of the resource.

### Changed

- A resource that ends successfully now stays cached for `maxAgeMs` after the last connection leaves, so late joiners piggyback on the finished result instead of triggering a fresh fetch. A resource that ends in error is still torn down immediately, so the next request gets a clean retry.
- Minimum Node.js version raised from 20 to 22.

### Fixed

- A connection joining an already-terminated resource now receives the terminal status (`end`/`error`) in its catch-up frame immediately and closes right away, instead of waiting indefinitely for a message that would never arrive.

## [0.1.0] - 2026-09-22

### Added

- Initial release: single-writer, in-flight coalescing WebSocket relay per resource (`/v0/:key`).
- First connection to write becomes the stream's writer by construction; later connections piggyback and catch up via the buffered `data` array.
- `end`/`error` terminal frames close every attached connection; a `WRITER_GONE` error is synthesized if the writer disconnects without sending one.
- `stream-coalescer` CLI entry point (`pnpm exec stream-coalescer server -l ...`).
- Cross-platform build scripts and CI (macOS, Windows, Linux).
