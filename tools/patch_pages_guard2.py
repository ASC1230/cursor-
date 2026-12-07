# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
t = p.read_text(encoding="utf-8")
old = """        start() {
          var _this = this;

          return _asyncToGenerator(function* () {
            for (var name of ['Title', 'EnterGame', 'Sub']) {"""
new = """        start() {
          var _this = this;

          return _asyncToGenerator(function* () {
            if (_this._inited) return;
            _this._inited = true;
            for (var name of ['Title', 'EnterGame', 'Sub']) {"""
if old in t:
    t = t.replace(old, new, 1)
    p.write_text(t, encoding="utf-8")
    print("guard added")
elif "if (_this._inited) return;" in t:
    print("already")
else:
    print("pattern missing")
