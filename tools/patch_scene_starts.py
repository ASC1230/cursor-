# -*- coding: utf-8 -*-
"""Patch SceneShell preview chunk: explicitly start HomeController; guard double init in Pages chunk."""
import re
from pathlib import Path

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
prev = root / "temp/programming/packer-driver/targets/preview/chunks"

# --- SceneShell ---
shell = prev / "ba/bacba41d182b4a06a68eab178a7c0ffedcf06e98.js"
t = shell.read_text(encoding="utf-8")
old = """        if (sceneName === SCENE_NAMES.Home) {
          _this2.node.addComponent(HomeController);
        } else if (sceneName === SCENE_NAMES.WorldMap) {"""
new = """        if (sceneName === SCENE_NAMES.Home) {
          var _home = _this2.node.addComponent(HomeController);
          void _home.start();
        } else if (sceneName === SCENE_NAMES.WorldMap) {"""
if old in t:
    t = t.replace(old, new)
    shell.write_text(t, encoding="utf-8")
    print("shell patched")
elif "void _home.start()" in t:
    print("shell already")
else:
    # loose: find addComponent(HomeController)
    m = re.search(r"node\.addComponent\(_crd && HomeController[\s\S]{0,200}?HomeController\) : HomeController\);", t)
    print("fallback match:", bool(m))

# --- Pages: add _inited guard ---
pages = prev / "21/2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
pt = pages.read_text(encoding="utf-8")
if "_inited" not in pt:
    pt = pt.replace(
        """        start() {
          var _this2 = this;

          return _asyncToGenerator(function* () {
            for (var name of ['Title', 'EnterGame', 'Sub']) {""",
        """        start() {
          var _this2 = this;

          return _asyncToGenerator(function* () {
            if (_this2._inited) return;
            _this2._inited = true;
            for (var name of ['Title', 'EnterGame', 'Sub']) {""",
        1,
    )
    if "_inited" not in pt:
        # try alternative shape
        pt = pt.replace(
            "this._useMock = false;\n        }",
            "this._useMock = false;\n          this._inited = false;\n        }",
            1,
        )
    pages.write_text(pt, encoding="utf-8")
    print("pages _inited:", "_inited" in pt)
else:
    print("pages already")
