#!/bin/bash
# 放在「博洛尼」文件夹最外面，双击打开灯光助手。
DIR="$(cd "$(dirname "$0")" && pwd)"
HELPER="$DIR/灯光助手"
if [ ! -f "$HELPER/package.json" ]; then
  osascript -e 'display dialog "没找到灯光助手文件夹。请把「点我启动灯光助手」放在「博洛尼」文件夹里。" buttons {"好"} default button 1'
  exit 1
fi
cd "$HELPER"
if curl -s -o /dev/null --max-time 1 "http://127.0.0.1:9030/api/health"; then
  open "http://127.0.0.1:9030/"
  exit 0
fi
if ! command -v node >/dev/null 2>&1; then
  osascript -e 'display dialog "这台电脑没有 Node.js，没法启动灯光助手。" buttons {"好"} default button 1'
  exit 1
fi
if [ ! -d node_modules ]; then
  npm install
fi
npm start
