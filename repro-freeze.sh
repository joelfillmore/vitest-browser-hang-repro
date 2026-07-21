#!/usr/bin/env bash
# Demonstrates vitest-dev/vitest#10791: browser mode has no run-level deadline
# on per-file execution. If the tester page dies without closing its websocket,
# the run hangs forever — testTimeout cannot fire because it runs inside the
# dead page.
#
# This script freezes the browser (SIGSTOP — sockets stay open) mid-run and
# watches vitest's output. A fixed version would fail the run with an error;
# the current version produces no further output until killed.
set -uo pipefail

log="$(mktemp)"
trap 'rm -f "$log"' EXIT

echo "starting vitest run (tests/freeze)..."
# one session so the files run sequentially (~20s) and the freeze lands mid-run
set -m
(pnpm exec vitest run tests/freeze --max-workers=1 2>&1 | tee "$log") &
run_pid=$!
set +m

sleep 5
if ! kill -0 "$run_pid" 2>/dev/null; then
    echo "vitest finished before the freeze — increase the per-file sleep"
    exit 1
fi
echo ""
echo ">>> freezing the browser with SIGSTOP (websocket stays open) <<<"
pkill -STOP -f headless_shell

# watch for output progress; the bug is that there will never be any
last_size=$(wc -c < "$log")
stalled=0
while kill -0 "$run_pid" 2>/dev/null; do
    sleep 5
    size=$(wc -c < "$log")
    if (( size != last_size )); then
        last_size=$size
        stalled=0
        continue
    fi
    stalled=$((stalled + 5))
    echo "... no vitest output for ${stalled}s (testTimeout is 10s and has not fired)"
    if (( stalled >= 45 )); then
        echo ""
        echo "HANG CONFIRMED: no output for 45s, no timeout fired, run never ends."
        echo "(cleaning up: killing the frozen run)"
        kill -KILL -- "-$run_pid" 2>/dev/null
        pkill -KILL -f headless_shell 2>/dev/null
        exit 0
    fi
done

echo "vitest exited on its own — the run did NOT hang (bug not reproduced)"
exit 1
