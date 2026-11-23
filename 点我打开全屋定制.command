#!/bin/bash
# 打开全屋定制交互页（可拖柜体、改毫米、算投影面积）
DIR="$(cd "$(dirname "$0")" && pwd)"
HELPER="$DIR/装修平面助手"
URL="http://127.0.0.1:9020/modules/全屋定制/index.html"
if [ ! -f "$HELPER/server.py" ]; then
  osascript -e 'display dialog "没找到装修平面助手。请把本文件放在「博洛尼」文件夹里。" buttons {"好"} default button 1'
  exit 1
fi
cd "$HELPER"
if ! curl -s -o /dev/null --max-time 1 "http://127.0.0.1:9020/api/health"; then
  # 后台启动工作台服务
  python3 server.py >/dev/null 2>&1 &
  for i in 1 2 3 4 5 6 7 8 9 10; do
    sleep 0.4
    if curl -s -o /dev/null --max-time 1 "http://127.0.0.1:9020/api/health"; then
      break
    fi
  done
fi
open "$URL"
