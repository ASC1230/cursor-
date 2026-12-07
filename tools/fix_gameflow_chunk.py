# -*- coding: utf-8 -*-
from pathlib import Path
import re

g = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\fb\fb435645d061209d4489c27d6a64b540934ba668.js"
)
t = g.read_text(encoding="utf-8")

if "returnExploreCenter" not in t:
    t = t.replace(
        """        static startExplore() {
          this.goto('Explore');
        }""",
        """        static startExplore() {
          this.goto('Explore');
        }

        static returnExploreCenter() {
          this.exploreSpawn = 'center';
          this.exploreZone = 'center';
          this.goto('Explore');
        }""",
    )
    print("added returnExploreCenter method")

# static field inits after class
if "GameFlow.exploreSpawn" not in t:
    t = t.replace(
        "GameFlow.metaPage = 'shop';",
        "GameFlow.metaPage = 'shop';\n      GameFlow.exploreSpawn = 'default';\n      GameFlow.exploreZone = 'center';\n      GameFlow.gateReadyPromptShown = false;\n      GameFlow.gateGuideActive = false;",
    )
    print("added static field inits")

g.write_text(t, encoding="utf-8")

# Pages Again callback
p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
pt = p.read_text(encoding="utf-8")
# around 回地图中央 replace next .startExplore or .openHome? read snippet via regex
m = re.search(r"回地图中央[\s\S]{0,400}", pt)
if m:
    snippet = m.group(0)
    print("snippet:", snippet[-120:].replace("\n", " "))
    if "startExplore" in snippet:
        pt = pt.replace(snippet, snippet.replace("startExplore()", "returnExploreCenter()", 1))
        print("replaced startExplore in Again")
    elif "returnExploreCenter" in snippet:
        print("Already returnExploreCenter")
    else:
        # maybe openHome only - force replace GameFlow).XXXX near Again
        pt2, n = re.subn(
            r"(回地图中央[\s\S]{0,350}?GameFlow\) : GameFlow\))\.(startExplore|openHome|startAdventure)\(\)",
            r"\1.returnExploreCenter()",
            pt,
            count=1,
        )
        if n:
            pt = pt2
            print("regex replaced Again callback")
        else:
            print("could not find Again callback method")
p.write_text(pt, encoding="utf-8")
print("done")
