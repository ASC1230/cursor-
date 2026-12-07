# -*- coding: utf-8 -*-
"""Result screen: failure also returns home (single Home button)."""
import re
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
t = p.read_text(encoding="utf-8")
i = t.find("'Again'")
if i < 0:
    print("no Again")
else:
    # find the end of the Again addTextButton statement: next "addTextButton)" occurrence after Home
    j = t.find("'Home'", i)
    k = t.find(");", j)
    # remove Again block
    a = t.rfind("(_crd && addTextButton", 0, i)
    removed = t[a:k + 2]
    print("removing len", len(removed))
    t = t[:a] + t[k + 2:]
p.write_text(t, encoding="utf-8")
print("Again left:", "'Again'" in t, "returnExploreCenter:", "returnExploreCenter" in t)
