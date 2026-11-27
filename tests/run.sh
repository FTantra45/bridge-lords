#!/usr/bin/env bash
# One command for the whole suite: tests/run.sh          (module + failure tests, ~3 min)
#                                  tests/run.sh --full   (adds the autopilot playtest of all 5 levels, slow)
# Starts its own static server on a free port and stops it afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1])')
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
for _ in $(seq 50); do curl -sf -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.1; done
URL="http://127.0.0.1:$PORT/"

python3 tests/modules_test.py "$URL"
python3 tests/resilience_test.py "$URL"
if [ "${1:-}" = "--full" ]; then
  # tee to a temp file, not /dev/stderr: reopening a redirected stderr file truncates the log written so far.
  PLAY=$(mktemp)
  python3 tests/playtest.py "$URL" | tee "$PLAY"
  python3 -c "
import sys, json
r = [json.loads(l) for l in open(sys.argv[1]) if l.startswith('{')]
ok = len(r) == 5 and all(x['result'] == 'Victory!' and not x['errors'] for x in r)
print('PLAYTEST ALL WON' if ok else 'PLAYTEST FAILED')
sys.exit(0 if ok else 1)" "$PLAY"
  rm -f "$PLAY"
fi
echo "ALL TESTS OK"
