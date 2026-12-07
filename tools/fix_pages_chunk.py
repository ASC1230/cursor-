# -*- coding: utf-8 -*-
import re
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
t = p.read_text(encoding="utf-8")
old = """        _move(dir) {
          var stages = this._stages();

          this._index = (this._index + dir + stages.length) % stages.length;

          this._refresh();
        }"""
new = """        _move(dir) {
          var stages = this._stages();
          var nextIdx = this._index + dir;
          if (nextIdx < 0 || nextIdx >= stages.length) return;
          this._index = nextIdx;
          this._refresh();
        }"""
if old in t:
    t = t.replace(old, new)
    print("move patched")
else:
    print("move pattern missing")

t2, n = re.subn(
    r"('Again'[\s\S]{0,500}?)\.startExplore\(\)",
    r"\1.returnExploreCenter()",
    t,
    count=1,
)
if n:
    t = t2
    print("Again -> returnExploreCenter")
else:
    print("Again pattern not found; startExplore count", t.count("startExplore()"))

# lock hint
t = t.replace(
    "this._lockLabel.string = unlocked ? '向右滑动查看下一关' : '通关上一章后解锁';",
    "var atStart = this._index <= 0; var atEnd = this._index >= stages.length - 1; this._lockLabel.string = unlocked ? (atStart ? '向右滑动查看下一关' : atEnd ? '向左返回上一关' : '左右滑动切换关卡') : '通关上一章后解锁';",
)
p.write_text(t, encoding="utf-8")

g = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\fb\fb435645d061209d4489c27d6a64b540934ba668.js"
)
gt = g.read_text(encoding="utf-8")
print("gf exploreSpawn", "exploreSpawn" in gt, "returnExploreCenter" in gt)
if "exploreSpawn" not in gt:
    print("WARNING GameFlow chunk missing exploreSpawn")
