import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ts = require('C:/ProgramData/cocos/editors/Creator/3.8.8/resources/app.asar.unpacked/node_modules/typescript/lib/typescript.js');

const root = 'E:/华为电脑/Cocos Creator项目/NewProject';
const srcPath = path.join(root, 'assets/scripts/world/ExploreController.ts');
const chunkPath = path.join(
  root,
  'temp/programming/packer-driver/targets/preview/chunks/18/18cb19d00f0fbf06261ac562e38ab14b04829077.js',
);

const src = fs.readFileSync(srcPath, 'utf8');
let out = ts.transpileModule(src, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2018,
    experimentalDecorators: true,
    useDefineForClassFields: false,
  },
  fileName: 'ExploreController.ts',
}).outputText;

// Strip imports / export keywords for embedding
out = out
  .replace(/^import[\s\S]*?;\s*/gm, '')
  .replace(/export\s+class\s+/g, 'class ')
  .replace(/export\s*\{[^}]*\};?/g, '')
  .replace(/const\s+\{\s*ccclass\s*\}\s*=\s*_decorator;?/g, '')
  .replace(/@ccclass\('ExploreController'\)\s*/g, '');

let wrapped2 = `System.register(["__unresolved_0", "cc", "__unresolved_1", "__unresolved_2", "__unresolved_3", "__unresolved_4", "__unresolved_5"], function (_export, _context) {
  "use strict";

  var _reporterNs, _cclegacy, __checkObsolete__, __checkObsoleteInNamespace__, _decorator, Color, Component, EventTouch, Graphics, Label, Node, UITransform, Vec3, Art, addLabel, addPanel, addSprite, addTextButton, GOLD, onTap, ORANGE, PAPER, ConfigDB, GameFlow, SaveManager, _dec, _class, _crd, ccclass, ExploreController;

  function _reportPossibleCrUseOfArt(extras) { _reporterNs.report("Art", "../ui/ArtPaths", _context.meta, extras); }
  function _reportPossibleCrUseOfaddLabel(extras) { _reporterNs.report("addLabel", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfaddPanel(extras) { _reporterNs.report("addPanel", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfaddSprite(extras) { _reporterNs.report("addSprite", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfaddTextButton(extras) { _reporterNs.report("addTextButton", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfGOLD(extras) { _reporterNs.report("GOLD", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfonTap(extras) { _reporterNs.report("onTap", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfORANGE(extras) { _reporterNs.report("ORANGE", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfPAPER(extras) { _reporterNs.report("PAPER", "../ui/UiKit", _context.meta, extras); }
  function _reportPossibleCrUseOfConfigDB(extras) { _reporterNs.report("ConfigDB", "../data/ConfigDB", _context.meta, extras); }
  function _reportPossibleCrUseOfGameFlow(extras) { _reporterNs.report("GameFlow", "../core/GameFlow", _context.meta, extras); }
  function _reportPossibleCrUseOfSaveManager(extras) { _reporterNs.report("SaveManager", "../core/SaveManager", _context.meta, extras); }

  return {
    setters: [function (_unresolved_) {
      _reporterNs = _unresolved_;
    }, function (_cc) {
      _cclegacy = _cc.cclegacy;
      __checkObsolete__ = _cc.__checkObsolete__;
      __checkObsoleteInNamespace__ = _cc.__checkObsoleteInNamespace__;
      _decorator = _cc._decorator;
      Color = _cc.Color;
      Component = _cc.Component;
      EventTouch = _cc.EventTouch;
      Graphics = _cc.Graphics;
      Label = _cc.Label;
      Node = _cc.Node;
      UITransform = _cc.UITransform;
      Vec3 = _cc.Vec3;
    }, function (_unresolved_2) {
      Art = _unresolved_2.Art;
    }, function (_unresolved_3) {
      addLabel = _unresolved_3.addLabel;
      addPanel = _unresolved_3.addPanel;
      addSprite = _unresolved_3.addSprite;
      addTextButton = _unresolved_3.addTextButton;
      GOLD = _unresolved_3.GOLD;
      onTap = _unresolved_3.onTap;
      ORANGE = _unresolved_3.ORANGE;
      PAPER = _unresolved_3.PAPER;
    }, function (_unresolved_4) {
      ConfigDB = _unresolved_4.ConfigDB;
    }, function (_unresolved_5) {
      GameFlow = _unresolved_5.GameFlow;
    }, function (_unresolved_6) {
      SaveManager = _unresolved_6.SaveManager;
    }],
    execute: function () {
      _crd = true;
      _cclegacy._RF.push({}, "aa7c35Wjy1BZdJK5RYH+Ck7", "ExploreController", undefined);
      __checkObsolete__(['_decorator', 'Color', 'Component', 'EventTouch', 'Graphics', 'Label', 'Node', 'UITransform', 'Vec3']);
      ({ ccclass } = _decorator);

${out}

      _export("ExploreController", ExploreController = (_dec = ccclass('ExploreController'), _dec(_class = ExploreController) || _class));

      _cclegacy._RF.pop();
      _crd = false;
    }
  };
});
`;

// strip tslib __decorate if present
wrapped2 = wrapped2.replace(/ExploreController = __decorate\(\[\s*ccclass\('ExploreController'\)\s*\], ExploreController\);\s*/g, '');
fs.writeFileSync(chunkPath, wrapped2);
console.log('wrote', chunkPath, 'bytes', wrapped2.length);

// also patch CastleBattle chunk: grass -> castle
const castleChunk = path.join(root, 'temp/programming/packer-driver/targets/preview/chunks/cc/ccc107b3b369ea6bcb1580fd32628bc303efb3e8.js');
let ct = fs.readFileSync(castleChunk, 'utf8');
ct = ct.replace("Art.grass, 750, 1334", "(Art.castle || Art.grass), 750, 1334");
ct = ct.replace(/await addSprite\(this\.node, 'Keep'[\s\S]*?\);/, '');
ct = ct.replace("GameFlow).startExplore()", "GameFlow).returnExploreCenter()");
ct = ct.replace('点格子上阵（耗金币）。野怪从上往下冲，守住下方古门。', '点格子上阵。先守几波野怪，最后出现 BOSS。');
fs.writeFileSync(castleChunk, ct);
console.log('castle chunk patched');
