#!/bin/bash
# 放在「博洛尼」文件夹最外面，双击就能开工作台。
DIR="$(cd "$(dirname "$0")" && pwd)"
HELPER="$DIR/装修平面助手"
if [ ! -f "$HELPER/server.py" ]; then
  osascript -e 'display dialog "没找到装修平面助手文件夹。请把「点我启动工作台」放在「博洛尼」文件夹里。" buttons {"好"} default button 1'
  exit 1
fi
cd "$HELPER"
if curl -s -o /dev/null --max-time 1 "http://127.0.0.1:9020/api/health"; then
  open "http://127.0.0.1:9020/modules/点位图/index.html"
  exit 0
fi
if ! command -v python3 >/dev/null 2>&1; then
  osascript -e 'display dialog "这台电脑没有 python3，没法启动工作台。" buttons {"好"} default button 1'
  exit 1
fi
python3 server.py
