# -*- coding: utf-8 -*-
"""Patch GameFlow ensureSceneScript in preview chunk to explicitly invoke start()."""
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\fb\fb435645d061209d4489c27d6a64b540934ba668.js"
)
t = p.read_text(encoding="utf-8")
old = """    if (!canvas.getComponent(Cls)) {
      canvas.addComponent(Cls);
    }"""
new = """    var comp = canvas.getComponent(Cls);
    if (!comp) comp = canvas.addComponent(Cls);
    if (comp && typeof comp.start === 'function') {
      void comp.start();
    }"""
if old in t:
    t = t.replace(old, new, 1)
    p.write_text(t, encoding="utf-8")
    print("patched ensureSceneScript")
elif "void comp.start();" in t:
    print("already")
else:
    print("pattern missing")
