#!/bin/bash
cd "$(dirname "$0")"
if curl -s -o /dev/null --max-time 1 "http://127.0.0.1:9020/api/health"; then
  open "http://127.0.0.1:9020/modules/点位图/index.html"
  exit 0
fi
if ! command -v python3 >/dev/null 2>&1; then
  osascript -e 'display dialog "这台电脑没有 python3，没法启动工作台。请先安装 Python 3。" buttons {"好"} default button 1'
  exit 1
fi
python3 server.py
