#!/bin/bash
# 打开西北旺 902 的 2D/3D 户型布置（floorplan-3d）
DIR="$(cd "$(dirname "$0")" && pwd)"
APP="$DIR/floorplan-3d"
URL="http://127.0.0.1:9040/"
if [ ! -f "$APP/index.html" ]; then
  osascript -e 'display dialog "没找到 floorplan-3d。请把本文件放在「博洛尼」文件夹里。" buttons {"好"} default button 1'
  exit 1
fi
cd "$APP"
if curl -s -o /dev/null --max-time 1 "$URL"; then
  open "$URL"
  exit 0
fi
python3 -m http.server 9040 >/dev/null 2>&1 &
for i in 1 2 3 4 5 6 7 8 9 10; do
  sleep 0.3
  if curl -s -o /dev/null --max-time 1 "$URL"; then
    break
  fi
done
open "$URL"
