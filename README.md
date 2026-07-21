# vitest browser mode: run hangs forever when the tester page dies silently

Reproduction for [vitest-dev/vitest#10791](https://github.com/vitest-dev/vitest/issues/10791).

In browser mode there is no run-level deadline on per-file execution. If the
tester page's JS context dies **without closing its websocket**, the run hangs
forever with no output: `testTimeout` and `retry` are enforced inside the
tester page itself, so once that context is gone they can never fire, and the
node side waits on an RPC created with `timeout: -1`.

## Setup

```bash
pnpm install
pnpm exec playwright install chromium
```

## Repro 1 — deterministic (freeze the tester)

```bash
pnpm repro:freeze
```

Starts a normal run (6 trivial files, ~3s each, `testTimeout: 10_000`), then
freezes the browser mid-run with `SIGSTOP`. The websocket stays open, so the
"Browser connection was closed" rescue path never fires. Expected from a fixed
version: the run fails with an error once the tester stops responding. Actual:
no further output, no timeout, the run never ends (the script gives up and
kills it after 45s of silence).

`SIGSTOP` is a stand-in for any silent tester death with the socket open:
a mid-run vite full-reload destroying the iframe context, a wedged renderer,
or the vite server unable to serve modules after disk exhaustion (#9437).

## Repro 2 — the organic trigger (mid-run dep discovery)

```bash
pnpm repro:reload
```

`vitest.config.js` registers a 10-line plugin serving `virtual:dep`, which
re-exports from `lodash-es`. Vite's initial dep scan (esbuild) cannot traverse
virtual modules, so `lodash-es` misses the first optimize pass. When
`tests/reload/trigger.test.js` imports it mid-run, vite re-optimizes and
full-reloads every connected page:

```
[vite] (client) new dependencies optimized: lodash-es
[vite] (client) optimized dependencies changed. reloading
[vitest] Vite unexpectedly reloaded a test. This may cause tests to fail, ...
```

The reload fires on every cold-cache run of this project. On a fast machine
vitest usually recovers (duplicated/failed runs per the warning). Under load —
more files, parallel sessions, constrained CPU (CI runners, docker) — the
reload lands while testers are mid-prepare/execute/cleanup and escalates to
the permanent hang of repro 1. We hit that repeatedly on GitHub Actions with a
~110-file suite: steady per-file output, then total silence for 18 minutes
until `timeout-minutes` cancelled the job. Real-world blind spots that cause
mid-run discovery: virtual modules (this repro, and e.g. token pipelines) and
computed dynamic-import specifiers.

## Where the unbounded waits live (vitest 4.1.10, still on main)

- `packages/browser/src/node/rpc.ts` — the orchestrator RPC is created with
  `timeout: -1`, so `orchestrator.createTesters([file])` can wait forever;
  pending calls are only rejected by the websocket `close` handler.
- `packages/browser/src/client/orchestrator.ts` — `sendEventToIframe` waits
  for `response:execute` on the BroadcastChannel. #10656 (post-4.1.10) added
  an acknowledgement timeout, which bounds "tester was already dead when the
  message was sent" — but after the ack the response wait is intentionally
  unbounded, so a tester that acks `execute` and then dies mid-file still
  hangs the run.

A liveness signal that persists for the duration of the work (e.g. a periodic
heartbeat while a file is executing, emitted from a worker so a sync-busy main
thread doesn't false-positive) would convert both repros into bounded, loud
failures.

## Environment

- vitest / @vitest/browser / @vitest/browser-playwright 4.1.10
- playwright 1.61.1, chromium headless shell
- reproduced on macOS 15 (arm64), ubuntu 24 containers (arm64), and GitHub
  Actions ubuntu runners (x64)
