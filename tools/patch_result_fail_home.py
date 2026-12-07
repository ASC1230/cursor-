# -*- coding: utf-8 -*-
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
t = p.read_text(encoding="utf-8")

old = """      } else {
        
      }
    });
    return _buildResult.apply(this, arguments);"""

new = """      } else {
        (_crd && addTextButton === void 0 ? (_reportPossibleCrUseOfaddTextButton({
          error: Error()
        }), addTextButton) : addTextButton)(canvas, 'Home', '\\u8FD4\\u56DE\\u9996\\u9875', 360, 80, 0, -180, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
          error: Error()
        }), GameFlow) : GameFlow).openHome());
        (_crd && addLabel === void 0 ? (_reportPossibleCrUseOfaddLabel({
          error: Error()
        }), addLabel) : addLabel)(canvas, 'Hint', '\\u56DE\\u9996\\u9875\\u540E\\u53EF\\u518D\\u6B21\\u8FDB\\u5165', 18, _crd && PAPER === void 0 ? (_reportPossibleCrUseOfPAPER({
          error: Error()
        }), PAPER) : PAPER, 0, -260, 560, 28, false);
      }
    });
    return _buildResult.apply(this, arguments);"""

if old in t:
    t = t.replace(old, new)
    p.write_text(t, encoding="utf-8")
    print("fail Home added")
else:
    print("pattern missing")
