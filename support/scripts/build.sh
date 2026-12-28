#!/usr/bin/env bash
set -euo pipefail
project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$project_root"
rm -rf dist
mkdir -p dist/server dist/.openai dist/drizzle
node -e 'const fs=require("fs");let s=fs.readFileSync("worker/index.js","utf8");s=s.replace("__LOGO_DATA__",fs.readFileSync("assets/logo.webp").toString("base64"));fs.writeFileSync("dist/server/index.js",s)'
cp .openai/hosting.json dist/.openai/hosting.json
cp drizzle/*.sql dist/drizzle/
echo "Support Worker built"
