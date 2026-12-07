# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
t = p.read_text(encoding="utf-8")
t = t.replace(
    'this._nameLabel.string = unlocked ? "" + stage.name : stage.name + "\\uFF08\\u672A\\u89E3\\u9501\\uFF09";',
    "this._nameLabel.string = '';",
)
t = t.replace(
    'this._lockLabel.string = unlocked ? atStart ? "向右滑动查看下一关" : atEnd ? "向左返回上一关" : "左右滑动切换关卡" : "通关上一章后解锁";',
    "this._lockLabel.string = unlocked ? (atStart ? '向右滑动查看下一关' : atEnd ? '' : '') : '通关上一章后解锁';",
)
t = t.replace('this._powerLabel.string = "战力 " + ', 'this._powerLabel.string = "" + ')
p.write_text(t, encoding="utf-8")
print("name blank:", "this._nameLabel.string = ''" in t)
print("power blank:", 'this._powerLabel.string = ""' in t)
