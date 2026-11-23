#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local file database for 装修平面助手. Open http://127.0.0.1:9020/"""

from __future__ import annotations

import json
import mimetypes
import os
import shutil
import socket
import subprocess
import sys
import time
from datetime import date
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote, urlparse

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
DB = DATA / "plan-db.json"
PREV = DATA / "plan-db.prev.json"
BACKUPS = DATA / "backups"
RENDERS = ROOT.parent / "效果图"
HOST = "127.0.0.1"
PORT = 9020
MAX_BODY = 20 * 1024 * 1024
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ROOM_ORDER = ["门厅", "玄关", "客餐厅", "客厅", "厨房", "主卧", "主卫", "次卧", "次卫", "多功能", "书房"]


def guess_room(stem: str) -> str:
    for room in sorted(ROOM_ORDER, key=len, reverse=True):
        if stem.startswith(room):
            return room
    return "其他"


def list_renders() -> dict:
    versions = []
    if not RENDERS.exists():
        return {"versions": []}
    for folder in RENDERS.iterdir():
        if not folder.is_dir() or folder.name.startswith("."):
            continue
        photos = []
        for f in folder.iterdir():
            if not f.is_file() or f.suffix.lower() not in IMAGE_EXT:
                continue
            photos.append({
                "file": f.name,
                "room": guess_room(f.stem),
                "url": "/renders/" + quote(folder.name) + "/" + quote(f.name)
            })
        photos.sort(key=lambda p: (
            ROOM_ORDER.index(p["room"]) if p["room"] in ROOM_ORDER else 99,
            p["file"]
        ))
        versions.append({
            "id": folder.name,
            "label": folder.name,
            "count": len(photos),
            "photos": photos
        })
    order = {"第四版": 0, "第三版": 1, "第二版": 2, "第一版": 3}
    versions.sort(key=lambda v: (order.get(v["id"], 50), v["id"]))
    return {"versions": versions}


def safe_render_file(rel: str) -> Path | None:
    rel = unquote(rel).lstrip("/")
    target = (RENDERS / rel).resolve()
    try:
        target.relative_to(RENDERS.resolve())
    except ValueError:
        return None
    if not target.is_file() or target.suffix.lower() not in IMAGE_EXT:
        return None
    return target


def atomic_write(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


def save_db(raw: bytes) -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    BACKUPS.mkdir(parents=True, exist_ok=True)
    if DB.exists():
        shutil.copy2(DB, PREV)
        day = BACKUPS / (date.today().isoformat() + ".json")
        if not day.exists():
            shutil.copy2(DB, day)
    atomic_write(DB, raw)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    def _send(self, code: int, body: bytes, ctype: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, PUT, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/health":
            self._send(200, b'{"ok":true}', "application/json; charset=utf-8")
            return
        if path == "/api/renders":
            raw = json.dumps(list_renders(), ensure_ascii=False).encode("utf-8")
            self._send(200, raw, "application/json; charset=utf-8")
            return
        if path.startswith("/renders/"):
            target = safe_render_file(path[len("/renders/"):])
            if not target:
                self._send(404, b'{"error":"not found"}', "application/json; charset=utf-8")
                return
            ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
            data = target.read_bytes()
            self._send(200, data, ctype)
            return
        if path == "/api/db":
            if not DB.exists():
                self._send(404, b'{"error":"empty"}', "application/json; charset=utf-8")
                return
            raw = DB.read_bytes()
            self._send(200, raw, "application/json; charset=utf-8")
            return
        return super().do_GET()

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        if path != "/api/db":
            self._send(404, b'{"error":"not found"}', "application/json; charset=utf-8")
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY:
            self._send(400, b'{"error":"bad size"}', "application/json; charset=utf-8")
            return
        raw = self.rfile.read(length)
        try:
            json.loads(raw.decode("utf-8"))
        except Exception:
            self._send(400, b'{"error":"bad json"}', "application/json; charset=utf-8")
            return
        save_db(raw)
        self._send(200, b'{"ok":true}', "application/json; charset=utf-8")


def pick_port(start: int) -> int:
    for port in range(start, start + 8):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                s.bind((HOST, port))
            except OSError:
                continue
            return port
    raise RuntimeError("没有空闲端口")


def main() -> None:
    os.chdir(ROOT)
    DATA.mkdir(parents=True, exist_ok=True)
    BACKUPS.mkdir(parents=True, exist_ok=True)
    port = pick_port(PORT)
    url = "http://%s:%s/modules/点位图/index.html" % (HOST, port)
    httpd = ThreadingHTTPServer((HOST, port), Handler)
    print("")
    print("装修平面助手已经打开。")
    print("请用浏览器看这个地址：")
    print("  " + url)
    print("数据保存在文件夹：")
    print("  " + str(DB))
    print("关掉这个黑窗口，工作台也会一起关掉。")
    print("")
    try:
        subprocess.Popen(["open", url])
    except Exception:
        pass
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n已关掉。")
        time.sleep(0.2)


if __name__ == "__main__":
    main()
