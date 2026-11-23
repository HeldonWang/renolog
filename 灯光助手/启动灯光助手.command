#!/bin/bash
cd "$(dirname "$0")"
if curl -s -o /dev/null --max-time 1 "http://127.0.0.1:9030/api/health"; then
  open "http://127.0.0.1:9030/"
  exit 0
fi
if ! command -v node >/dev/null 2>&1; then
  osascript -e 'display dialog "这台电脑没有 Node.js，没法启动灯光助手。请先安装 Node 再双击。" buttons {"好"} default button 1'
  exit 1
fi
if [ ! -d node_modules ]; then
  npm install
fi
npm start
