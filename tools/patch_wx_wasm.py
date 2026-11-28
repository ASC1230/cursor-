# -*- coding: utf-8 -*-
"""One-shot local helpers for WeChat minigame WASM black-screen debugging."""
from __future__ import annotations

import json
import os
import re
import sys

CC_JS = r"E:\华为电脑\Cocos Creator项目\NewProject\build\wechatgame\cocos-js\cc.js"
SETTINGS = r"C:\Users\lenovo\AppData\Local\微信开发者工具\User Data\ed8461ab1234904c2024e5e3db39a821\WeappLocalData\localstorage_b72da75d79277d2f5f9c30c9177be57e.json"


def inspect_cc():
    with open(CC_JS, "r", encoding="utf-8", errors="ignore") as f:
        s = f.read()
    print("cc.js chars", len(s))
    pats = [
        "WASM:!0",
        "WASM:true",
        '"WASM":!0',
        '"WASM":true',
        "WASM]:!0",
        "WASM]=!0",
        "WASM]=true",
        "WXWebAssembly",
    ]
    for pat in pats:
        print(pat, s.count(pat))
    hits = [m.start() for m in re.finditer("WASM", s)]
    print("WASM count", len(hits))
    for i in hits[:20]:
        print(repr(s[max(0, i - 60) : i + 80]))
    print("patched flag", s.count('e[qo.WASM]=typeof WXWebAssembly==="object"'))
    print("old flag", s.count("e[qo.WASM]=!0"))
    print("spine.wasm", s.count("spine.wasm"), "spine.asm", s.count("spine.asm"))


def patch_cc():
    with open(CC_JS, "r", encoding="utf-8", errors="ignore") as f:
        s = f.read()
    orig = s
    replacements = [
        ("e[qo.WASM]=!0", 'e[qo.WASM]=typeof WXWebAssembly==="object"'),
        ("e[qo.WASM]=true", 'e[qo.WASM]=typeof WXWebAssembly==="object"'),
    ]
    for a, b in replacements:
        n = s.count(a)
        if n:
            s = s.replace(a, b)
            print("replaced", n, "x", a, "->", b)
    bak = CC_JS + ".bak"
    if not os.path.exists(bak):
        with open(bak, "w", encoding="utf-8", newline="") as f:
            f.write(orig)
        print("backup", bak)
    with open(CC_JS, "w", encoding="utf-8", newline="") as f:
        f.write(s)
    print("patched", CC_JS)
    return 0


def inspect_wx_settings():
    with open(SETTINGS, "r", encoding="utf-8") as f:
        data = json.load(f)
    print("top keys", list(data.keys()))
    def walk(obj, prefix=""):
        if isinstance(obj, dict):
            for k, v in obj.items():
                lk = str(k).lower()
                if any(x in lk for x in ("port", "cli", "service", "security", "debug")):
                    if not isinstance(v, (dict, list)):
                        print(prefix + k, "=", v)
                walk(v, prefix + k + ".")
        elif isinstance(obj, list) and obj and not isinstance(obj[0], (dict, list)):
            return
        elif isinstance(obj, list):
            for i, v in enumerate(obj[:3]):
                walk(v, prefix + f"[{i}].")
    walk(data)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "inspect"
    if cmd == "inspect":
        inspect_cc()
    elif cmd == "patch":
        raise SystemExit(patch_cc())
    elif cmd == "wx":
        inspect_wx_settings()
    else:
        raise SystemExit("unknown cmd")
