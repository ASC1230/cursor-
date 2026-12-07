# -*- coding: utf-8 -*-
"""Patch Boot preview chunk with _inited guard (duplicate component start)."""
from pathlib import Path
import json

root = Path(r"E:\华为电脑\Cocos Creator项目\NewProject")
im = json.loads((root / "temp/programming/packer-driver/targets/preview/import-map.json").read_text(encoding="utf-8"))
target = None
for k, v in im["imports"].items():
    if k.endswith("Boot.ts"):
        target = root / "temp/programming/packer-driver/targets/preview" / v.replace("./", "")
        break
print("boot chunk", target)
t = target.read_text(encoding="utf-8")
old = """      start() {
        var _this = this;

        return _asyncToGenerator(function* () {
          if (typeof document !== 'undefined') {"""
new = """      start() {
        var _this = this;

        return _asyncToGenerator(function* () {
          if (_this._inited) return;
          _this._inited = true;
          if (typeof document !== 'undefined') {"""
if old in t:
    t = t.replace(old, new, 1)
    target.write_text(t, encoding="utf-8")
    print("boot guard added")
elif "_inited" in t:
    print("already")
else:
    print("pattern missing")
