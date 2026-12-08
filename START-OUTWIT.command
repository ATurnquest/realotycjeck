#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
backend_pid=""
frontend_pid=""
cleanup() {
  if [ -n "$frontend_pid" ]; then kill "$frontend_pid" 2>/dev/null || true; fi
  if [ -n "$backend_pid" ]; then kill "$backend_pid" 2>/dev/null || true; fi
}
trap cleanup EXIT
trap 'exit 0' INT TERM
trap 'echo "OUTWIT could not start. Send the error above to your teammate."; read -r -p "Press Return to close. " || true' ERR
if [ ! -f backend/.env ] || [ ! -f backend/dist/http/server.js ] || [ ! -f node_modules/vite/bin/vite.js ] || [ ! -x backend/.venv/bin/python ]; then
  echo "Please run SETUP.command first."
  read -r -p "Press Return to close. "
  exit 1
fi
for port in 8788 5173; do
  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port $port is already in use. Close any other running OUTWIT window and retry."
    read -r -p "Press Return to close. "
    exit 1
  fi
done
node --env-file=backend/.env -e '
  const t=process.env.BACKEND_SERVICE_TOKEN;
  if(!t || !/^[A-Za-z0-9_-]+$/.test(t)) throw Error("Missing or invalid local backend token");
  require("fs").writeFileSync(".dev.vars","REALITYCHECK_BACKEND_URL=http://127.0.0.1:8788\nREALITYCHECK_BACKEND_TOKEN="+t+"\n",{mode:0o600});
'
echo "Starting OUTWIT. Keep this Terminal window open while playing."
(
  cd backend
  export BACKEND_HOST=127.0.0.1 BACKEND_PORT=8788 WEBROUTER_PYTHON=.venv/bin/python
  exec node --env-file=.env dist/http/server.js
) &
backend_pid=$!
for ((i=0;i<60;i++)); do
  if curl -fsS --max-time 2 http://127.0.0.1:8788/health >/dev/null 2>&1; then break; fi
  kill -0 "$backend_pid" 2>/dev/null || { echo "Backend exited."; exit 1; }
  sleep 1
done
curl -fsS --max-time 2 http://127.0.0.1:8788/health >/dev/null
node node_modules/vite/bin/vite.js dev --host 127.0.0.1 --port 5173 --strictPort &
frontend_pid=$!
for ((i=0;i<120;i++)); do
  if curl -fsS --max-time 3 http://127.0.0.1:5173/ >/dev/null 2>&1; then
    open http://127.0.0.1:5173/
    echo "OUTWIT is ready. Press Control+C in this window to stop."
    wait "$frontend_pid"
    exit $?
  fi
  kill -0 "$frontend_pid" 2>/dev/null || { echo "Website exited."; exit 1; }
  sleep 1
done
echo "Website did not become ready. Check the errors above."
exit 1
