# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\64\644425f669a8b1abd33d203c6f06bb825991094b.js"
)
t = p.read_text(encoding="utf-8")
if "cluePiece" in t:
    print("already")
else:
    needle = "shard: 'art/items/shard',"
    insert = """shard: 'art/items/shard',
    cards: 'art/items/cards',
    castle: 'art/tiles/castle',
    cluePiece: { n: 'art/items/shard', e: 'art/items/cards', w: 'art/props/fungus', s: 'art/props/bridge', c: 'art/items/wind', full: 'art/items/clues' },
    gear: { staff: 'art/player/staffs', blade: 'art/pages/forge', sword: 'art/pages/weapon' },
    hud: { avatarBar: 'art/ui/avatar', pause: 'art/ui/settings', taskBtn: 'art/ui/task', bagBtn: 'art/ui/bag', compass: 'art/ui/nav_map', taskPanel: 'art/pages/totem', bagPanel: 'art/pages/eggs', pausePopup: 'art/pages/mount', exploreChrome: 'art/pages/explore', clueReady: 'art/pages/spirit', win: 'art/pages/skin', fail: 'art/pages/collection' },"""
    if needle not in t:
        print("needle missing")
    else:
        t = t.replace(needle, insert, 1)
        t = t.replace(
            "hero_dada: 'art/heroes/dada'",
            "hero_dada: 'art/heroes/dada', hero_shield: 'art/heroes/dun', hero_healer: 'art/heroes/gugu', hero_archer: 'art/heroes/bengbeng'",
            1,
        )
        p.write_text(t, encoding="utf-8")
        print("patched")
