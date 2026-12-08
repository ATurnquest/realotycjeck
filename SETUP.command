#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
trap 'echo "Setup stopped. Send the error above to your teammate (never send API keys)."; read -r -p "Press Return to close. " || true' ERR
echo "OUTWIT - first-time Mac setup"
if ! command -v node >/dev/null || ! command -v npm >/dev/null || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22 || (a===22 && b>=12)?0:1)'; then
  echo "Install the current Node.js LTS from https://nodejs.org/en/download, then reopen this file."
  open https://nodejs.org/en/download
  read -r -p "Press Return to close. "
  exit 1
fi
if ! command -v python3 >/dev/null || ! python3 -c 'import sys;sys.exit(0 if sys.version_info >= (3,11) else 1)'; then
  echo "Install Python 3.11 or newer from python.org, then reopen this file."
  open https://www.python.org/downloads/macos/
  read -r -p "Press Return to close. "
  exit 1
fi
if [ ! -f backend/.env ]; then
  echo "For live AI features, create your own Gemini API key at https://aistudio.google.com/apikey."
  echo "Press Return without a key to set up the image quiz only."
  read -r -s -p "Gemini API key (hidden): " key
  echo
  printf '%s' "$key" | node --input-type=module -e '
    import fs from "node:fs";
    import {randomBytes} from "node:crypto";
    const key=fs.readFileSync(0,"utf8").trim();
    if(key && !/^[A-Za-z0-9_-]+$/.test(key)) throw Error("Invalid API key format");
    const token=randomBytes(32).toString("hex");
    const env=fs.readFileSync("backend/.env.example","utf8")
      .replace(/^GEMINI_API_KEY=.*$/m,"GEMINI_API_KEY="+key)
      .replace(/^WEB_RESEARCH_PROVIDER=.*$/m,"WEB_RESEARCH_PROVIDER=webrouter")
      .replace(/^WEBROUTER_PYTHON=.*$/m,"WEBROUTER_PYTHON=.venv/bin/python")
      .replace(/^BACKEND_SERVICE_TOKEN=.*$/m,"BACKEND_SERVICE_TOKEN="+token);
    fs.writeFileSync("backend/.env",env,{mode:0o600,flag:"wx"});
  '
  unset key
fi
echo "Installing website dependencies..."
npm ci --legacy-peer-deps
echo "Installing backend dependencies..."
(
  cd backend
  npm ci
  python3 -m venv .venv
  .venv/bin/python -m pip install -r python/requirements.txt
  npm run build
)
node --env-file=backend/.env -e 'if(!process.env.BACKEND_SERVICE_TOKEN)throw Error("Missing BACKEND_SERVICE_TOKEN in backend/.env");'
echo "Setup complete. Open START-OUTWIT.command next."
read -r -p "Press Return to close. " || true
