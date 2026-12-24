#!/bin/bash
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  osascript -e 'display alert "Open Arc needs Node.js" message "Install the LTS version from https://nodejs.org, then open Open Arc again."'
  exit 1
fi

if [ ! -d node_modules/electron ] || [ ! -d node_modules/@fontsource-variable/geist ]; then
  npm ci || exit 1
fi

npm run desktop
