# -*- coding: utf-8 -*-
import re
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
t = p.read_text(encoding="utf-8")
t2, n = re.subn(
    r'if \(this\._powerLabel\) this\._powerLabel\.string = "\\u6218\\u529B " \+ \([\s\S]*?\)\.power\(\);',
    "if (this._powerLabel) this._powerLabel.string = '';",
    t,
    count=1,
)
print("power replaced", n)
p.write_text(t2, encoding="utf-8")
