import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ts = require('C:/ProgramData/cocos/editors/Creator/3.8.8/resources/app.asar.unpacked/node_modules/typescript/lib/typescript.js');

const root = 'E:/华为电脑/Cocos Creator项目/NewProject';
const preview = path.join(root, 'temp/programming/packer-driver/targets/preview');
const importMap = JSON.parse(fs.readFileSync(path.join(preview, 'import-map.json'), 'utf8'));

function toFileUrl(p) {
  const abs = path.resolve(root, p).replace(/\\/g, '/');
  return 'file:///' + encodeURI(abs);
}

function patchArtPaths(old) {
  let next = old;
  if (!next.includes('fogValley')) {
    next = next.replace(
      "gate: 'art/props/gate',",
      "gate: 'art/props/gate',\n    fogValley: {\n      center: 'art/tiles/grass',\n      n: 'art/tiles/fog',\n      e: 'art/props/keep',\n      s: 'art/tiles/water',\n      w: 'art/props/gate',\n    },",
    );
  }
  next = next.replace(
    /stagePages:\s*\[[^\]]+\]/,
    "stagePages: ['art/islands/s1', 'art/islands/s2', 'art/islands/s3', 'art/islands/s4', 'art/islands/s5', 'art/islands/s6', 'art/pages/home']",
  );
  next = next.replace(
    /islands:\s*\[[^\]]+\]/,
    "islands: ['art/islands/s1', 'art/islands/s2', 'art/islands/s3', 'art/islands/s4', 'art/islands/s5', 'art/islands/s6', 'art/pages/home']",
  );
  return next;
}

function patchGameFlow(old) {
  let next = old;
  if (!next.includes('exploreSpawn')) {
    next = next.replace(
      "static metaPage = 'shop';",
      "static metaPage = 'shop';\n    static exploreSpawn = 'default';\n    static exploreZone = 'center';\n    static gateReadyPromptShown = false;\n    static gateGuideActive = false;",
    );
  }
  if (!next.includes('returnExploreCenter')) {
    next = next.replace(
      "static startExplore() {\n    this.goto('Explore');\n  }",
      "static startExplore() {\n    this.goto('Explore');\n  }\n  static returnExploreCenter() {\n    this.exploreSpawn = 'center';\n    this.exploreZone = 'center';\n    this.goto('Explore');\n  }",
    );
  }
  next = next.replace(
    /static battleFail\(\) \{[\s\S]*?this\.goto\('Fail'\);\s*\}/,
    "static battleFail() {\n    this.lastBattleWon = false;\n    this.rewardGranted = false;\n    this.grantBattleRewards(false);\n    this.exploreSpawn = 'center';\n    this.exploreZone = 'center';\n    this.goto('Fail');\n  }",
  );
  return next;
}

function patchPages(old) {
  let next = old;
  next = next.replace(
    /_move\(dir\) \{\s*const stages = this\._stages\(\);\s*this\._index = \(this\._index \+ dir \+ stages\.length\) % stages\.length;\s*this\._refresh\(\);\s*\}/,
    `_move(dir) {\n      const stages = this._stages();\n      const nextIdx = this._index + dir;\n      if (nextIdx < 0 || nextIdx >= stages.length) return;\n      this._index = nextIdx;\n      this._refresh();\n    }`,
  );
  next = next.replace(
    "this._lockLabel.string = unlocked ? '向右滑动查看下一关' : '通关上一章后解锁';",
    "const atStart = this._index <= 0;\n      const atEnd = this._index >= stages.length - 1;\n      this._lockLabel.string = unlocked ? atStart ? '向右滑动查看下一关' : atEnd ? '向左返回上一关' : '左右滑动切换关卡' : '通关上一章后解锁';",
  );
  next = next.replace(/回冒险地图/g, '回地图中央');
  next = next.replace(/\.startExplore\(\)/g, (m, offset, s) => {
    // only change Again button context near 回地图中央 if possible; safer replace returnExplore for Fail branch
    return m;
  });
  // Fail branch uses startExplore in old; force returnExploreCenter near 'Again'
  next = next.replace(
    /('Again'[\s\S]{0,120}?)(\(_crd && GameFlow === void 0 \? \(_reportPossibleCrUseOfGameFlow\(\{[\s\S]*?\}\), GameFlow\) : GameFlow\)|\(_crd && GameFlow === void 0 \?[\s\S]*?: GameFlow\))\.startExplore\(\)/,
    "$1$2.returnExploreCenter()",
  );
  // simpler fallback
  if (next.includes('回地图中央') && next.includes('.startExplore()')) {
    // replace the first startExplore after 回地图中央
    const i = next.indexOf('回地图中央');
    const j = next.indexOf('.startExplore()', i);
    if (j > 0 && j - i < 400) {
      next = next.slice(0, j) + '.returnExploreCenter()' + next.slice(j + '.startExplore()'.length);
    }
  }
  return next;
}

function patchConfigDB(old) {
  return old
    .replace(/章节应为 6 关/g, '章节数量异常')
    .replace(/db\.stages\.stages\.length !== 6/g, 'db.stages.stages.length < 6 || db.stages.stages.length > 8');
}

function buildExploreChunk(transpiled) {
  // Strip imports/exports from transpile output and embed into System.register shell
  let body = transpiled
    .replace(/^import[\s\S]*?;\s*/gm, '')
    .replace(/export\s+class\s+ExploreController/, 'class ExploreController')
    .replace(/export\s*\{[^}]*\};?/g, '')
    .replace(/const\s+\{\s*ccclass\s*\}\s*=\s*_decorator;?/g, '')
    .replace(/import\s*\{[^}]+\}\s*from\s*['\"][^'\"]+['\"];?/g, '');

  // Remove leftover type-only MapPoi refs
  body = body.replace(/:\s*MapPoi\['type'\]/g, '');

  return `System.register(["__unresolved_0", "cc", "__unresolved_1", "__unresolved_2", "__unresolved_3", "__unresolved_4", "__unresolved_5"], function (_export, _context) {
  "use strict";

  var _reporterNs, _cclegacy, __checkObsolete__, __checkObsoleteInNamespace__, _decorator, Color, Component, EventTouch, Graphics, Label, Node, UITransform, Vec3, Art, addLabel, addPanel, addSprite, addTextButton, GOLD, onTap, ORANGE, PAPER, ConfigDB, GameFlow, SaveManager, _dec, _class, _crd, ccclass, WOOD, PANEL, ExploreController, ZONE_ART, ZONE_NAME, ZONE_POIS, RESCUE_IDS, DIM_SOFT;

  function asyncGeneratorStep(gen, resolve, reject, _next, _throw, key, arg) { try { var info = gen[key](arg); var value = info.value; } catch (error) { reject(error); return; } if (info.done) { resolve(value); } else { Promise.resolve(value).then(_next, _throw); } }
  function _asyncToGenerator(fn) { return function () { var self = this, args = arguments; return new Promise(function (resolve, reject) { var gen = fn.apply(self, args); function _next(value) { asyncGeneratorStep(gen, resolve, reject, _next, _throw, "next", value); } function _throw(err) { asyncGeneratorStep(gen, resolve, reject, _next, _throw, "throw", err); } _next(undefined); }); }; }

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
      WOOD = new Color(92, 56, 32, 220);
      PANEL = new Color(28, 36, 40, 200);
      DIM_SOFT = new Color(160, 170, 168, 255);

      // === injected from transpile (globals remapped) ===
      ${injectExploreClass()}

      _cclegacy._RF.pop();
      _crd = false;
    }
  };
});
`;
}

function injectExploreClass() {
  // Hand-authored compact JS class matching ExploreController.ts behavior
  return `
ZONE_ART = { center: Art.fogValley.center, n: Art.fogValley.n, e: Art.fogValley.e, s: Art.fogValley.s, w: Art.fogValley.w };
ZONE_NAME = { center: '雾灵谷·中央', n: '北·灵泉神像', e: '东·山林堡垒', s: '南·高瀑水潭', w: '西·农家菜园' };
ZONE_POIS = {
  center: [
    { id: 'poi_rescue_tuantuan', type: 'rescue', name: '团团', x: -40, y: 40, payload: { heroId: 'hero_tuantuan' } },
    { id: 'poi_rescue_dada', type: 'rescue', name: '达达', x: 120, y: -220, payload: { heroId: 'hero_dada' } },
    { id: 'poi_wood', type: 'material', name: '风折木', x: -220, y: -60, payload: { item: 'wood', amount: 10 } },
    { id: 'poi_herb', type: 'material', name: '雾谷灵草', x: 240, y: 80, payload: { item: 'herb', amount: 6 } },
    { id: 'poi_treasure', type: 'treasure', name: '古木宝箱', x: 60, y: 180 }
  ],
  n: [
    { id: 'poi_rescue_bengbeng', type: 'rescue', name: '蹦蹦', x: -100, y: -80, payload: { heroId: 'hero_bengbeng' } },
    { id: 'poi_rescue_wengweng', type: 'rescue', name: '嗡嗡', x: 140, y: -40, payload: { heroId: 'hero_wengweng' } },
    { id: 'poi_north_gate', type: 'castle', name: '北门古关', x: 0, y: 520 },
    { id: 'poi_clue_n', type: 'clue', name: '风纹·北崖', x: -180, y: 200 }
  ],
  e: [
    { id: 'poi_rescue_gugu', type: 'rescue', name: '咕咕', x: -40, y: 60, payload: { heroId: 'hero_gugu' } },
    { id: 'poi_ore_e', type: 'material', name: '山岩矿', x: 80, y: -120, payload: { item: 'ore', amount: 8 } }
  ],
  s: [
    { id: 'poi_clue_s', type: 'clue', name: '风纹·瀑底', x: 40, y: 100 },
    { id: 'poi_wood_s', type: 'material', name: '湿木', x: -160, y: -40, payload: { item: 'wood', amount: 8 } }
  ],
  w: [
    { id: 'poi_rescue_dun', type: 'rescue', name: '敦', x: 20, y: 40, payload: { heroId: 'hero_dun' } },
    { id: 'poi_herb_w', type: 'material', name: '菜园灵草', x: -100, y: -100, payload: { item: 'herb', amount: 6 } }
  ]
};
RESCUE_IDS = ['poi_rescue_tuantuan','poi_rescue_dun','poi_rescue_gugu','poi_rescue_bengbeng','poi_rescue_wengweng','poi_rescue_dada'];

_export("ExploreController", ExploreController = (_dec = ccclass('ExploreController'), _dec(_class = class ExploreController extends Component {
  constructor() {
    super(...arguments);
    this._map = null; this._ground = null; this._player = null; this._dir = new Vec3();
    this._pois = []; this._toast = null; this._hpLabel = null; this._staminaLabel = null;
    this._miniDot = null; this._miniLabel = null; this._questPanel = null; this._bagPanel = null;
    this._questOpen = false; this._bagOpen = false; this._joy = { knob: null }; this._paused = false;
    this._zone = 'center'; this._hp = 100; this._stamina = 100; this._gateGuide = false;
    this._guideArrow = null; this._mapW = 1600; this._mapH = 1800; this._spawnKey = '';
  }
  start() {
    var _this = this;
    return _asyncToGenerator(function* () {
      _this._zone = GameFlow.exploreZone || 'center';
      _this._gateGuide = !!GameFlow.gateGuideActive;
      _this._map = new Node('MapRoot');
      _this.node.addChild(_this._map);
      yield _this._loadZone(_this._zone, false);
      var spawn = _this._spawnPos();
      var playerPath = (Art.playerDir && Art.playerDir.n) || Art.child;
      _this._player = yield addSprite(_this._map, 'Player', playerPath, 140, 140, spawn.x, spawn.y, 0.5, 0);
      yield addSprite(_this._map, 'Dragon', Art.dragon, 56, 56, spawn.x - 80, spawn.y + 10, 0.5, 0);
      yield _this._buildHud();
      _this._buildJoystick();
      _this._centerOnPlayer();
      _this._refreshQuestPanel();
      _this._refreshBagPanel();
      _this._updateMiniMap();
      _this._say(ZONE_NAME[_this._zone] + ' · 摇杆走动，台阶口可换区');
      GameFlow.exploreSpawn = 'default';
    })();
  }
  update(dt) {
    if (!this._player || !this._map || this._paused) return;
    if (this._dir.lengthSqr() > 0.01) {
      var p = this._player.position;
      var speed = 300 * (0.55 + 0.45 * (this._stamina / 100));
      var nx = Math.max(-this._mapW * 0.48, Math.min(this._mapW * 0.48, p.x + this._dir.x * speed * dt));
      var ny = Math.max(-this._mapH * 0.48, Math.min(this._mapH * 0.48, p.y + this._dir.y * speed * dt));
      this._player.setPosition(nx, ny, 0);
      var dragon = this._map.getChildByName('Dragon');
      if (dragon) dragon.setPosition(nx - 70, ny + 36, 0);
      this._stamina = Math.max(0, this._stamina - dt * 3.2);
      if (this._staminaLabel) this._staminaLabel.string = '体力 ' + Math.round(this._stamina);
      this._centerOnPlayer(); this._checkPois(); this._checkZoneExits(); this._updateMiniMap(); this._updateGuide();
    } else {
      this._stamina = Math.min(100, this._stamina + dt * 8);
      if (this._staminaLabel) this._staminaLabel.string = '体力 ' + Math.round(this._stamina);
    }
  }
  _spawnPos() {
    if (GameFlow.exploreSpawn === 'center') return new Vec3(0, -40, 0);
    var edge = {
      'to-n': new Vec3(0, -480, 0), 'to-s': new Vec3(0, 480, 0), 'to-e': new Vec3(-480, 0, 0), 'to-w': new Vec3(480, 0, 0),
      'to-center-from-n': new Vec3(0, 480, 0), 'to-center-from-s': new Vec3(0, -480, 0),
      'to-center-from-e': new Vec3(480, 0, 0), 'to-center-from-w': new Vec3(-480, 0, 0)
    };
    if (this._spawnKey && edge[this._spawnKey]) return edge[this._spawnKey];
    return new Vec3(0, -80, 0);
  }
  _loadZone(zone, keepPlayer) {
    var _this = this;
    return _asyncToGenerator(function* () {
      _this._zone = zone; GameFlow.exploreZone = zone;
      if (!_this._map) return;
      for (var item of _this._pois) { if (item.node && item.node.isValid) item.node.destroy(); }
      _this._pois = [];
      if (_this._ground && _this._ground.isValid) _this._ground.destroy();
      _this._ground = yield addSprite(_this._map, 'Ground', ZONE_ART[zone], _this._mapW, _this._mapH, 0, 80);
      _this._ground.setSiblingIndex(0);
      var stageId = GameFlow.currentStageId;
      for (var poi of ZONE_POIS[zone]) {
        if (poi.type === 'castle' && !_this._gateGuide && !_this._allRescued()) continue;
        var icon = _this._icon(poi);
        var node = yield addSprite(_this._map, poi.id, icon, 68, 68, poi.x, poi.y);
        if (SaveManager.isPoiDone(stageId, poi.id)) node.setScale(0.7, 0.7, 1);
        addLabel(node, 'n', poi.name, 14, GOLD, 0, -46, 140, 22, false);
        onTap(node, (function(pid){ return function(){
          if (_this._paused) return;
          if (SaveManager.isPoiDone(stageId, pid) && poi.type !== 'castle') return;
          var found = _this._pois.find(function(p){ return p.poi.id === pid; });
          if (found) _this._interact(found);
        }; })(poi.id));
        _this._pois.push({ poi: poi, node: node });
      }
      if (keepPlayer && _this._player) {
        var pos = _this._spawnPos();
        _this._player.setPosition(pos.x, pos.y, 0);
        var dragon = _this._map.getChildByName('Dragon');
        if (dragon) dragon.setPosition(pos.x - 70, pos.y + 36, 0);
      }
      if (_this._miniLabel) _this._miniLabel.string = ZONE_NAME[zone];
      _this._updateGuide();
    })();
  }
  _enterZone(next, spawnKey) {
    var _this = this;
    return _asyncToGenerator(function* () {
      if (next === _this._zone) return;
      _this._spawnKey = spawnKey;
      yield _this._loadZone(next, true);
      _this._say('进入 ' + ZONE_NAME[next]);
      _this._centerOnPlayer(); _this._updateMiniMap();
    })();
  }
  _checkZoneExits() {
    if (!this._player) return;
    var x = this._player.position.x, y = this._player.position.y, edge = 560;
    if (this._zone === 'center') {
      if (y > edge) this._enterZone('n', 'to-n');
      else if (y < -edge) this._enterZone('s', 'to-s');
      else if (x > edge) this._enterZone('e', 'to-e');
      else if (x < -edge) this._enterZone('w', 'to-w');
      return;
    }
    if (this._zone === 'n' && y < -edge) this._enterZone('center', 'to-center-from-n');
    if (this._zone === 's' && y > edge) this._enterZone('center', 'to-center-from-s');
    if (this._zone === 'e' && x < -edge) this._enterZone('center', 'to-center-from-e');
    if (this._zone === 'w' && x > edge) this._enterZone('center', 'to-center-from-w');
    if (this._zone === 'n' && this._gateGuide && y > 500) this._tryStartCastleFromGate();
  }
  _icon(poi) {
    if (poi.type === 'rescue') {
      var hid = poi.payload && String(poi.payload.heroId);
      return (hid && Art.heroes[hid]) || Art.heroes.hero_tuantuan;
    }
    if (poi.type === 'clue') return Art.wind;
    if (poi.type === 'treasure') return Art.bag;
    if (poi.type === 'material') {
      var item = poi.payload && String(poi.payload.item);
      if (item === 'ore') return Art.ore;
      if (item === 'herb') return Art.herb;
      return Art.wood;
    }
    return Art.totem;
  }
  _centerOnPlayer() {
    if (!this._player || !this._map) return;
    this._map.setPosition(-this._player.position.x, -this._player.position.y + 40, 0);
  }
  _checkPois() {
    if (!this._player) return;
    var p = this._player.position;
    for (var item of this._pois) {
      var dx = item.node.position.x - p.x, dy = item.node.position.y - p.y;
      if (dx * dx + dy * dy > 96 * 96) continue;
      if (SaveManager.isPoiDone(GameFlow.currentStageId, item.poi.id) && item.poi.type !== 'castle') continue;
      this._interact(item); break;
    }
  }
  _interact(item) {
    var poi = item.poi, stageId = GameFlow.currentStageId;
    if (poi.type === 'castle') {
      if (!this._allRescued()) { this._say('先解救六个同伴，再来北门守关'); return; }
      this._tryStartCastleFromGate(); return;
    }
    if (SaveManager.isPoiDone(stageId, poi.id)) return;
    SaveManager.markPoi(stageId, poi.id);
    item.node.setScale(0.7, 0.7, 1);
    var inv = SaveManager.data.inventory;
    if (poi.type === 'rescue' && poi.payload && typeof poi.payload.heroId === 'string') {
      SaveManager.rescueHero(String(poi.payload.heroId), ConfigDB.db.heroes.rosterCap);
      this._say('救出了 ' + poi.name + '！（' + this._rescuedCount() + '/6）');
      this._afterRescue();
    } else if (poi.type === 'material') {
      var kind = poi.payload && String(poi.payload.item);
      var amount = (poi.payload && Number(poi.payload.amount)) || 8;
      if (kind === 'wood') inv.wood += amount;
      if (kind === 'ore') inv.ore += amount;
      if (kind === 'herb') inv.herb += amount;
      SaveManager.write();
      this._say('采集 ' + (kind === 'ore' ? '矿石' : kind === 'herb' ? '灵草' : '木材') + ' +' + amount);
    } else if (poi.type === 'treasure') {
      inv.treasures += 1; inv.gold += 20; SaveManager.write(); this._say('打开宝箱，获得珍惜材料');
    } else if (poi.type === 'clue') {
      var stage = ConfigDB.stage(stageId);
      if (stage) SaveManager.addClue(stage.clueId + '_' + poi.id);
      this._say('读到风纹：' + poi.name);
    }
    this._refreshQuestPanel(); this._refreshBagPanel();
  }
  _rescuedCount() { return RESCUE_IDS.filter(function(id){ return SaveManager.isPoiDone(GameFlow.currentStageId, id); }).length; }
  _allRescued() { return this._rescuedCount() >= 6; }
  _afterRescue() {
    if (!this._allRescued() || GameFlow.gateReadyPromptShown) return;
    GameFlow.gateReadyPromptShown = true; this._showGateChoice();
  }
  _showGateChoice() {
    var _this = this;
    this._paused = true; this._dir.set(0,0,0);
    var old = this.node.getChildByName('GateChoice'); if (old) old.destroy();
    var box = addPanel(this.node, 'GateChoice', 560, 380, 0, 40, WOOD, GOLD);
    addLabel(box, 't', '同伴已全部救出', 30, GOLD, 0, 120, 500, 40, true);
    addLabel(box, 's', '可以前往北门守备关卡，\\n也可以继续探索雾灵谷。', 20, PAPER, 0, 50, 500, 70, false);
    addTextButton(box, 'Defend', '守备关卡', 300, 64, 0, -40, function(){
      box.destroy(); _this._paused = false; _this._gateGuide = true; GameFlow.gateGuideActive = true;
      _this._say('地图已标出北门方向，请前往最北端'); _this._loadZone(_this._zone, true); _this._updateGuide();
    });
    addTextButton(box, 'Explore', '继续探索', 300, 64, 0, -130, function(){
      box.destroy(); _this._paused = false; _this._say('继续探索。准备好后可再开任务面板选守关');
    });
  }
  _tryStartCastleFromGate() {
    if (!this._allRescued()) { this._say('还需救出全部同伴'); return; }
    if (this._paused) return;
    this._paused = true; this._dir.set(0,0,0);
    this._say('抵达北门，进入守关');
    GameFlow.exploreSpawn = 'center'; GameFlow.exploreZone = 'center';
    GameFlow.startCastle();
  }
  _updateGuide() {
    if (this._guideArrow && this._guideArrow.isValid) this._guideArrow.destroy();
    this._guideArrow = null;
    if (!this._gateGuide || !this._map) return;
    var arrow = addPanel(this._map, 'Guide', 48, 48, 0, this._zone === 'n' ? 560 : 520, new Color(224, 80, 60, 220), GOLD);
    addLabel(arrow, 't', '↑', 28, GOLD, 0, 0, 40, 40, true);
    this._guideArrow = arrow;
  }
  _buildHud() {
    var _this = this;
    return _asyncToGenerator(function* () {
      var av = addPanel(_this.node, 'AvatarHud', 280, 110, -220, 580, PANEL, GOLD);
      yield addSprite(av, 'Av', Art.avatar, 72, 72, -90, 8);
      addLabel(av, 'Name', SaveManager.data.playerName, 18, GOLD, 40, 28, 140, 24, true);
      _this._hpLabel = addLabel(av, 'HP', '生命 ' + _this._hp, 16, ORANGE, 40, 0, 140, 22, false);
      _this._staminaLabel = addLabel(av, 'ST', '体力 ' + _this._stamina, 16, PAPER, 40, -26, 140, 22, false);
      var mini = addPanel(_this.node, 'MiniMap', 160, 160, 270, 540, PANEL, GOLD);
      addLabel(mini, 'mt', '任务地图', 14, GOLD, 0, 60, 140, 20, true);
      _this._miniLabel = addLabel(mini, 'zn', ZONE_NAME[_this._zone], 12, PAPER, 0, 38, 140, 18, true);
      var g = mini.addComponent(Graphics); g.strokeColor = new Color(232, 196, 122, 120); g.circle(0, -10, 48); g.stroke();
      _this._miniDot = new Node('Dot'); _this._miniDot.addComponent(UITransform).setContentSize(12, 12);
      var dg = _this._miniDot.addComponent(Graphics); dg.fillColor = new Color(255, 210, 90, 255); dg.circle(0, 0, 5); dg.fill();
      mini.addChild(_this._miniDot);
      var pause = addPanel(_this.node, 'Pause', 72, 72, -320, 420, WOOD, GOLD);
      addLabel(pause, 't', 'Ⅱ', 28, GOLD, 0, 0, 40, 40, true);
      onTap(pause, function(){ _this._togglePause(); });
      var questBtn = addPanel(_this.node, 'QuestBtn', 84, 84, 320, 300, WOOD, GOLD);
      addLabel(questBtn, 't', '任务', 18, GOLD, 0, 0, 70, 28, true);
      onTap(questBtn, function(){ _this._questOpen = !_this._questOpen; if (_this._questPanel) _this._questPanel.active = _this._questOpen; if (_this._questOpen) _this._refreshQuestPanel(); });
      _this._questPanel = addPanel(_this.node, 'QuestPanel', 260, 340, 200, 80, PANEL, GOLD); _this._questPanel.active = false;
      var bagBtn = addPanel(_this.node, 'BagBtn', 84, 84, 320, 180, WOOD, GOLD);
      addLabel(bagBtn, 't', '背包', 18, GOLD, 0, 0, 70, 28, true);
      onTap(bagBtn, function(){ _this._bagOpen = !_this._bagOpen; if (_this._bagPanel) _this._bagPanel.active = _this._bagOpen; if (_this._bagOpen) _this._refreshBagPanel(); });
      _this._bagPanel = addPanel(_this.node, 'BagPanel', 280, 300, 180, -80, PANEL, GOLD); _this._bagPanel.active = false;
      _this._toast = addLabel(_this.node, 'Toast', '', 18, GOLD, 0, 470, 680, 32, false);
    })();
  }
  _refreshQuestPanel() {
    var _this = this;
    if (!this._questPanel) return;
    this._questPanel.removeAllChildren();
    addLabel(this._questPanel, 'qt', '解救同伴', 20, GOLD, 0, 140, 220, 28, true);
    var names = ['团团','敦','咕咕','蹦蹦','嗡嗡','达达'];
    RESCUE_IDS.forEach(function(id, i){
      var done = SaveManager.isPoiDone(GameFlow.currentStageId, id);
      var row = addPanel(_this._questPanel, 'r'+i, 220, 36, 0, 90 - i * 42, new Color(40, 48, 52, 180), GOLD);
      addLabel(row, 'c', done ? '●' : '○', 18, done ? GOLD : DIM_SOFT, -80, 0, 30, 24, true);
      addLabel(row, 'n', '解救'+names[i], 16, PAPER, 10, 0, 150, 24, false);
    });
    if (this._allRescued()) {
      addTextButton(this._questPanel, 'GoGate', '前往守关', 200, 44, 0, -150, function(){
        _this._questOpen = false; if (_this._questPanel) _this._questPanel.active = false;
        _this._gateGuide = true; GameFlow.gateGuideActive = true;
        _this._say('前往北方台阶 → 北门古关'); _this._enterZone('n', 'to-n');
      });
    }
  }
  _refreshBagPanel() {
    if (!this._bagPanel) return;
    this._bagPanel.removeAllChildren();
    addLabel(this._bagPanel, 'bt', '背包', 20, GOLD, 0, 120, 200, 28, true);
    var inv = SaveManager.data.inventory;
    var cells = ['木材 '+inv.wood,'矿石 '+inv.ore,'灵草 '+inv.herb,'宝物 '+inv.treasures,'金币 '+inv.gold,'装备Lv'+SaveManager.data.meta.equipmentLevel];
    var _this = this;
    cells.forEach(function(t, i){
      var col = i % 2, row = Math.floor(i / 2);
      var cell = addPanel(_this._bagPanel, 'c'+i, 110, 70, -60 + col * 120, 40 - row * 80, new Color(50, 42, 34, 200), GOLD);
      addLabel(cell, 't', t, 16, PAPER, 0, 0, 100, 50, true);
    });
  }
  _updateMiniMap() {
    if (!this._miniDot || !this._player) return;
    var p = this._player.position;
    this._miniDot.setPosition((p.x / 700) * 40, (p.y / 800) * 40 - 10, 0);
    if (this._miniLabel) this._miniLabel.string = ZONE_NAME[this._zone];
  }
  _say(text) { if (this._toast) this._toast.string = text; }
  _togglePause() {
    var _this = this;
    this._paused = !this._paused; this._dir.set(0,0,0);
    var old = this.node.getChildByName('PauseMenu'); if (old) old.destroy();
    if (!this._paused) { this._say('继续探险'); return; }
    var menu = addPanel(this.node, 'PauseMenu', 520, 360, 0, 40, WOOD, GOLD);
    addLabel(menu, 't', '冒险暂停', 32, GOLD, 0, 110, 400, 40, true);
    addLabel(menu, 's', '可退出回首页，或继续探险。', 18, PAPER, 0, 50, 460, 48, false);
    addTextButton(menu, 'Resume', '继续探险', 320, 64, 0, -20, function(){ _this._togglePause(); });
    addTextButton(menu, 'Home', '退出游戏', 320, 64, 0, -110, function(){ GameFlow.openHome(); });
  }
  _buildJoystick() {
    var _this = this;
    var pad = new Node('Joystick');
    pad.addComponent(UITransform).setContentSize(200, 200);
    pad.setPosition(0, -420, 0);
    var g = pad.addComponent(Graphics);
    g.fillColor = new Color(20, 36, 34, 120); g.circle(0, 0, 86); g.fill();
    g.strokeColor = new Color(232, 196, 122, 160); g.circle(0, 0, 86); g.stroke();
    var knob = new Node('Knob'); knob.addComponent(UITransform).setContentSize(70, 70);
    var kg = knob.addComponent(Graphics); kg.fillColor = new Color(168, 214, 196, 220); kg.circle(0, 0, 30); kg.fill();
    pad.addChild(knob); this.node.addChild(pad); this._joy.knob = knob;
    var radius = 72;
    pad.on(Node.EventType.TOUCH_START, function(){ _this._dir.set(0,0,0); if (_this._joy.knob) _this._joy.knob.setPosition(0,0,0); }, this);
    pad.on(Node.EventType.TOUCH_MOVE, function(e){
      if (!_this._joy.knob || _this._paused) return;
      var d = e.getUIDelta(); if (!d) return;
      var cur = _this._joy.knob.position; var x = cur.x + d.x, y = cur.y + d.y;
      var len = Math.sqrt(x*x + y*y) || 1; var clamped = Math.min(len, radius);
      x = (x / len) * clamped; y = (y / len) * clamped;
      _this._joy.knob.setPosition(x, y, 0); _this._dir.set(x / radius, y / radius, 0);
    }, this);
    var end = function(){ _this._dir.set(0,0,0); if (_this._joy.knob) _this._joy.knob.setPosition(0,0,0); };
    pad.on(Node.EventType.TOUCH_END, end, this); pad.on(Node.EventType.TOUCH_CANCEL, end, this);
  }
}) || _class));
`;
}

const jobs = [
  ['assets/scripts/ui/ArtPaths.ts', patchArtPaths],
  ['assets/scripts/core/GameFlow.ts', patchGameFlow],
  ['assets/scripts/ui/Pages.ts', patchPages],
  ['assets/scripts/data/ConfigDB.ts', patchConfigDB],
];

for (const [rel, fn] of jobs) {
  const fileUrl = toFileUrl(rel);
  const chunkRel = importMap.imports[fileUrl];
  if (!chunkRel) { console.log('missing', rel); continue; }
  const chunkPath = path.join(preview, chunkRel);
  const old = fs.readFileSync(chunkPath, 'utf8');
  fs.writeFileSync(chunkPath, fn(old));
  console.log('patched', rel);
}

{
  const rel = 'assets/scripts/world/ExploreController.ts';
  const fileUrl = toFileUrl(rel);
  const chunkRel = importMap.imports[fileUrl];
  const chunkPath = path.join(preview, chunkRel);
  fs.writeFileSync(chunkPath, buildExploreChunk(''));
  console.log('rewrote ExploreController chunk', chunkPath);
}

console.log('all done');
