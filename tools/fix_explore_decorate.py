# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\18\18cb19d00f0fbf06261ac562e38ab14b04829077.js"
)
t = p.read_text(encoding="utf-8")
# remove __decorate block
import re

t2, n = re.subn(
    r"ExploreController = __decorate\(\[\s*ccclass\('ExploreController'\)\s*\], ExploreController\);\s*",
    "",
    t,
)
print("removed", n)
# ensure single export
if t2.count("_export(\"ExploreController\"") == 0:
    t2 = t2.replace(
        "_cclegacy._RF.pop();",
        '_export("ExploreController", ExploreController = (_dec = ccclass(\'ExploreController\'), _dec(_class = ExploreController) || _class));\n\n      _cclegacy._RF.pop();',
        1,
    )
p.write_text(t2, encoding="utf-8")
print("decorate left", "__decorate" in t2)
