# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\ba\bacba41d182b4a06a68eab178a7c0ffedcf06e98.js"
)
t = p.read_text(encoding="utf-8")
old = """              _this.node.addComponent(_crd && HomeController === void 0 ? (_reportPossibleCrUseOfHomeController({
                error: Error()
              }), HomeController) : HomeController);"""
new = """              var _home = _this.node.addComponent(_crd && HomeController === void 0 ? (_reportPossibleCrUseOfHomeController({
                error: Error()
              }), HomeController) : HomeController);
              void _home.start();"""
if old in t:
    t = t.replace(old, new)
    p.write_text(t, encoding="utf-8")
    print("patched")
else:
    print("missing")
