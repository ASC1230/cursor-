# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(r"E:\华为电脑\Cocos Creator项目\NewProject\assets\scripts\core\GameFlow.ts")
t = p.read_text(encoding="utf-8")
old = """    static battleFail(): void {
        this.lastBattleWon = false;
        this.rewardGranted = false;
        this.grantBattleRewards(false);
        this.goto('Fail');
    }"""
new = """    static battleFail(): void {
        this.lastBattleWon = false;
        this.rewardGranted = false;
        this.grantBattleRewards(false);
        this.exploreSpawn = 'center';
        this.exploreZone = 'center';
        this.goto('Fail');
    }"""
if old in t:
    p.write_text(t.replace(old, new), encoding="utf-8")
    print("battleFail patched")
elif "exploreSpawn = 'center'" in t and "battleFail" in t:
    print("battleFail already has exploreSpawn")
else:
    print("pattern not found")
    idx = t.find("battleFail")
    print(repr(t[idx:idx+220]))
