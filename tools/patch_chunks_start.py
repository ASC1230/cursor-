# -*- coding: utf-8 -*-
"""Patch preview chunks: SceneShell start(), Pages buildHome, Explore/Castle _inited guards."""
import re
from pathlib import Path

prev = Path(r"E:\华为电脑\Cocos Creator项目\NewProject\temp\programming\packer-driver\targets\preview\chunks")

# ---------- SceneShell ----------
shell = prev / "ba/bacba41d182b4a06a68eab178a7c0ffedcf06e98.js"
t = shell.read_text(encoding="utf-8")

# undo previous explicit start block
t = t.replace(
    """              var _home = _this.node.addComponent(_crd && HomeController === void 0 ? (_reportPossibleCrUseOfHomeController({
                error: Error()
              }), HomeController) : HomeController);
              void _home.start();""",
    """              var _this3 = _this.node;
              var _H = _crd && HomeController === void 0 ? (_reportPossibleCrUseOfHomeController({
                error: Error()
              }), HomeController) : HomeController;
              var _home = _this3.getComponent(_H) || _this3.addComponent(_H);
              yield _home.start();""",
)

t = t.replace(
    """              _this.node.addComponent(_crd && ExploreController === void 0 ? (_reportPossibleCrUseOfExploreController({
                error: Error()
              }), ExploreController) : ExploreController);""",
    """              var _E = _crd && ExploreController === void 0 ? (_reportPossibleCrUseOfExploreController({
                error: Error()
              }), ExploreController) : ExploreController;
              var _ex = _this.node.getComponent(_E) || _this.node.addComponent(_E);
              yield _ex.start();""",
)

t = t.replace(
    """              _this.node.addComponent(_crd && CastleBattleController === void 0 ? (_reportPossibleCrUseOfCastleBattleController({
                error: Error()
              }), CastleBattleController) : CastleBattleController);""",
    """              var _C = _crd && CastleBattleController === void 0 ? (_reportPossibleCrUseOfCastleBattleController({
                error: Error()
              }), CastleBattleController) : CastleBattleController;
              var _bat = _this.node.getComponent(_C) || _this.node.addComponent(_C);
              yield _bat.start();""",
)
shell.write_text(t, encoding="utf-8")
print("shell: hasHomeYield", "yield _home.start()" in t, "explore", "_ex.start()" in t, "castle", "_bat.start()" in t)

# ---------- Pages ----------
pages = prev / "21/2176e9f9bad77ed13e4f065268a59faaa77faee1.js"
pt = pages.read_text(encoding="utf-8")
old_build_home = """  function _buildHome() {
    _buildHome = _asyncToGenerator(function* (canvas) {
      if (!canvas.getComponent(HomeController)) {
        canvas.addComponent(HomeController);
      }
    });"""
new_build_home = """  function _buildHome() {
    _buildHome = _asyncToGenerator(function* (canvas) {
      var _h = canvas.getComponent(HomeController);
      if (!_h) _h = canvas.addComponent(HomeController);
      yield _h.start();
    });"""
if old_build_home in pt:
    pt = pt.replace(old_build_home, new_build_home)
    print("pages buildHome patched")
else:
    print("pages buildHome shape missing")

if "var _initedGuard" not in pt:
    # constructor guard field already added before; ensure start guard
    if "if (_this2._inited) return;" not in pt:
        pt = pt.replace(
            """        start() {
          var _this2 = this;

          return _asyncToGenerator(function* () {
            for (var name of ['Title', 'EnterGame', 'Sub']) {""",
            """        start() {
          var _this2 = this;

          return _asyncToGenerator(function* () {
            if (_this2._inited) return;
            _this2._inited = true;
            for (var name of ['Title', 'EnterGame', 'Sub']) {""",
            1,
        )
    print("pages inited:", "if (_this2._inited) return;" in pt)
pages.write_text(pt, encoding="utf-8")

# ---------- Explore ----------
ex = prev / "18/18cb19d00f0fbf06261ac562e38ab14b04829077.js"
et = ex.read_text(encoding="utf-8")
if "_inited" not in et:
    et = et.replace(
        "    async start() {\n        this._zone = ",
        "    async start() {\n        if (this._inited) return;\n        this._inited = true;\n        this._zone = ",
    )
    et = et.replace(
        "        this._enteringCastle = false;",
        "        this._enteringCastle = false;\n        this._inited = false;",
    )
    ex.write_text(et, encoding="utf-8")
print("explore inited:", "_inited" in ex.read_text(encoding="utf-8"))
