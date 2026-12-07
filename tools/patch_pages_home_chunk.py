# -*- coding: utf-8 -*-
"""Replace HomeController._buildMockHome in the preview chunk with a text-free overlay."""
import re
from pathlib import Path

p = Path(
    r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks\21\2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
)
t = p.read_text(encoding="utf-8")

start_marker = "        _buildMockHome() {"
end_marker = "        _buildFallbackHome() {"
i = t.find(start_marker)
j = t.find(end_marker)
if i < 0 or j < 0:
    raise SystemExit(f"markers not found i={i} j={j}")

new_body = """        _buildMockHome() {
          var _this3 = this;

          return _asyncToGenerator(function* () {
            // 整页图已含名字/等级/货币/战力，只铺透明热区
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitSet', 72, 72, 312, 585, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('codex'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitQuest', 108, 108, -312, 400, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('quest'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitAchieve', 108, 108, -312, 268, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('achieve'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitEvolve', 108, 108, -312, 136, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('evolve'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitShop', 108, 108, 312, 400, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('shop'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitRole', 108, 108, 312, 268, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('role'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitCodex', 108, 108, 312, 136, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('codex'));
            var islandHit = (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'IslandSwipe', 520, 400, 0, 110, () => undefined);
            islandHit.on(Node.EventType.TOUCH_START, e => {
              var loc = e && e.getUILocation && e.getUILocation();
              _this3._touchX = loc ? loc.x : 0;
            }, _this3);
            islandHit.on(Node.EventType.TOUCH_END, e => {
              var loc = e && e.getUILocation && e.getUILocation();
              if (!loc) return;
              var dx = loc.x - _this3._touchX;
              if (dx > 70) _this3._move(-1);else if (dx < -70) _this3._move(1);
            }, _this3);
            (_crd && addLabel === void 0 ? (_reportPossibleCrUseOfaddLabel({
              error: Error()
            }), addLabel) : addLabel)(_this3.node, 'Prev', '\\u3008', 56, GOLD, -300, 110, 70, 70, true);
            (_crd && addLabel === void 0 ? (_reportPossibleCrUseOfaddLabel({
              error: Error()
            }), addLabel) : addLabel)(_this3.node, 'Next', '\\u3009', 56, GOLD, 300, 110, 70, 70, true);
            (_crd && onTap === void 0 ? (_reportPossibleCrUseOfonTap({
              error: Error()
            }), onTap) : onTap)(_this3.node.getChildByName('Prev'), () => _this3._move(-1));
            (_crd && onTap === void 0 ? (_reportPossibleCrUseOfonTap({
              error: Error()
            }), onTap) : onTap)(_this3.node.getChildByName('Next'), () => _this3._move(1));

            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'HitGo', 520, 120, 0, -450, () => _this3._go());
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'NavMap', 150, 96, -270, -605, () => undefined);
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'NavSpirit', 150, 96, -80, -605, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('spirit'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'NavRole', 150, 96, 80, -605, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('role'));
            (_crd && addHit === void 0 ? (_reportPossibleCrUseOfaddHit({
              error: Error()
            }), addHit) : addHit)(_this3.node, 'NavShop', 150, 96, 250, -605, () => (_crd && GameFlow === void 0 ? (_reportPossibleCrUseOfGameFlow({
              error: Error()
            }), GameFlow) : GameFlow).openMeta('shop'));
            for (var name of ['IslandSwipe', 'Prev', 'Next', 'NavMap', 'NavSpirit', 'NavRole', 'NavShop', 'HitGo']) {
              var n = _this3.node.getChildByName(name);
              if (n) n.setSiblingIndex(_this3.node.children.length - 1);
            }
          })();
        }

"""

t = t[:i] + new_body + t[j:]

# _refresh: blank the three labels
t = t.replace(
    "_this._nameLabel.string = unlocked ? \"\".concat(stage.name) : \"\".concat(stage.name, \"\\uFF08\\u672A\\u89E3\\u9501\\uFF09\");",
    "_this._nameLabel.string = '';",
)
p.write_text(t, encoding="utf-8")
print("home body replaced; has NameLive:", "NameLive" in t, "PowerLive:", "PowerLive" in t)
