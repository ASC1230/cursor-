import { _decorator, Color, Component, EventTouch, Graphics, Node, UITransform, Vec3 } from 'cc';
import { Art, CASTLE_GATES } from '../ui/ArtPaths';
import { addHit, addSprite, onTap } from '../ui/UiKit';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow } from '../core/GameFlow';
import { SaveManager } from '../core/SaveManager';
import { MapPoi } from '../data/GameTypes';

const { ccclass } = _decorator;
type ZoneId = 'center' | 'n' | 'e' | 's' | 'w';

interface ZonePoi {
    id: string;
    type: MapPoi['type'] | 'gear' | 'gate';
    name: string;
    x: number;
    y: number;
    icon?: string;
    payload?: Record<string, string | number>;
}

const ZONE_ART: Record<ZoneId, string> = {
    center: Art.fogValley.center,
    n: Art.fogValley.n,
    e: Art.fogValley.e,
    s: Art.fogValley.s,
    w: Art.fogValley.w,
};

/** 大方图世界坐标（预览框仍是 750×1334，镜头只显示窗口） */
const ZONE_POIS: Record<ZoneId, ZonePoi[]> = {
    center: [
        { id: 'poi_clue_c', type: 'clue', name: '中央水车碎片', x: 0, y: 60, icon: Art.cluePiece.c },
        { id: 'poi_mat_box', type: 'material', name: '机关匣', x: -170, y: 130, icon: Art.wood, payload: { item: 'wood', amount: 1 } },
        { id: 'poi_mat_herb_c', type: 'material', name: '草药束', x: -270, y: -40, icon: Art.herb, payload: { item: 'herb', amount: 1 } },
        { id: 'poi_gear_sword', type: 'gear', name: '长剑', x: 190, y: -90, icon: Art.gear.sword, payload: { gear: 'sword' } },
    ],
    n: [
        { id: 'poi_clue_n', type: 'clue', name: '北神像碎片', x: 170, y: 90, icon: Art.cluePiece.n },
        { id: 'poi_mat_herb_n', type: 'material', name: '草药束', x: -130, y: -210, icon: Art.herb, payload: { item: 'herb', amount: 1 } },
        { id: 'poi_mat_ore_n', type: 'material', name: '灵石', x: 50, y: 40, icon: Art.ore, payload: { item: 'ore', amount: 1 } },
        { id: 'poi_gear_staff', type: 'gear', name: '法杖', x: -210, y: 110, icon: Art.gear.staff, payload: { gear: 'staff' } },
    ],
    e: [
        { id: 'poi_clue_e', type: 'clue', name: '东堡垒碎片', x: 40, y: 230, icon: Art.cluePiece.e },
        { id: 'poi_rescue_shield', type: 'rescue', name: '盾卫少女', x: -30, y: 40, icon: Art.heroes.hero_shield, payload: { heroId: 'hero_dun' } },
        { id: 'poi_mat_box_e', type: 'material', name: '机关匣', x: 110, y: -170, icon: Art.wood, payload: { item: 'wood', amount: 1 } },
        { id: 'poi_mat_ore_e', type: 'material', name: '灵石', x: 230, y: 70, icon: Art.ore, payload: { item: 'ore', amount: 1 } },
        { id: 'poi_gear_blade', type: 'gear', name: '朴刀', x: -90, y: -50, icon: Art.gear.blade, payload: { gear: 'blade' } },
    ],
    s: [
        { id: 'poi_clue_s', type: 'clue', name: '南瀑潭碎片', x: 210, y: 90, icon: Art.cluePiece.s },
        { id: 'poi_rescue_archer', type: 'rescue', name: '弓手壮汉', x: -190, y: 40, icon: Art.heroes.hero_archer, payload: { heroId: 'hero_bengbeng' } },
        { id: 'poi_mat_ore_s', type: 'material', name: '灵石', x: 20, y: -70, icon: Art.ore, payload: { item: 'ore', amount: 1 } },
    ],
    w: [
        { id: 'poi_clue_w', type: 'clue', name: '西菜园碎片', x: 90, y: 20, icon: Art.cluePiece.w },
        { id: 'poi_rescue_healer', type: 'rescue', name: '药童少年', x: -70, y: -40, icon: Art.heroes.hero_healer, payload: { heroId: 'hero_gugu' } },
        { id: 'poi_mat_herb_w', type: 'material', name: '草药束', x: -150, y: -130, icon: Art.herb, payload: { item: 'herb', amount: 1 } },
    ],
};

const CLUE_IDS = ['poi_clue_c', 'poi_clue_n', 'poi_clue_e', 'poi_clue_s', 'poi_clue_w'];

const MOB_ART = [
    Art.enemies.enemy_mantis,
    Art.enemies.enemy_bat,
    Art.enemies.enemy_shell,
    Art.enemies.enemy_scorpion,
];

@ccclass('ExploreController')
export class ExploreController extends Component {
    private _map: Node | null = null;
    private _ground: Node | null = null;
    private _player: Node | null = null;
    private _dir = new Vec3();
    private _pois: { poi: ZonePoi; node: Node }[] = [];
    private _mobs: { node: Node; hp: number }[] = [];
    private _joyKnob: Node | null = null;
    private _paused = false;
    private _zone: ZoneId = 'center';
    private _stamina = 100;
    private _spawnKey = '';
    private _enteringCastle = false;
    private _overlay: Node | null = null;
    private _gateSpawned = false;
    private _mobTimer = 8;
    private _inited = false;
    /** 大方图可跑图；预览框固定 750×1334，镜头跟角色只露窗口 */
    private readonly _mapW = 1600;
    private readonly _mapH = 1600;

    async start(): Promise<void> {
        if (this._inited) return;
        this._inited = true;
        this._zone = GameFlow.exploreZone || 'center';

        this._map = new Node('MapRoot');
        this.node.addChild(this._map);
        await this._loadZone(this._zone, false);

        const spawn = this._spawnPos();
        this._player = await addSprite(this._map, 'Player', Art.playerDir.n, 140, 140, spawn.x, spawn.y, 0.5, 0);
        await addSprite(this._map, 'Dragon', Art.dragon, 56, 56, spawn.x - 80, spawn.y + 10, 0.5, 0);

        await this._buildHud();
        this._buildJoystick();
        this._centerOnPlayer();
        GameFlow.exploreSpawn = 'default';

        if (this._allClues()) await this._ensureGate();
    }

    update(dt: number): void {
        if (!this._player || !this._map || this._paused || this._enteringCastle) return;
        if (this._dir.lengthSqr() > 0.01) {
            const p = this._player.position;
            const speed = 300 * (0.55 + 0.45 * (this._stamina / 100));
            const nx = Math.max(-this._mapW * 0.48, Math.min(this._mapW * 0.48, p.x + this._dir.x * speed * dt));
            const ny = Math.max(-this._mapH * 0.48, Math.min(this._mapH * 0.48, p.y + this._dir.y * speed * dt));
            this._player.setPosition(nx, ny, 0);
            const dragon = this._map.getChildByName('Dragon');
            if (dragon) dragon.setPosition(nx - 70, ny + 36, 0);
            this._stamina = Math.max(0, this._stamina - dt * 3.2);
            this._centerOnPlayer();
            this._checkPois();
            this._checkZoneExits();
            this._checkMobs(dt);
        } else {
            this._stamina = Math.min(100, this._stamina + dt * 8);
            this._checkMobs(dt);
        }
        this._tickMobSpawn(dt);
    }

    private _spawnPos(): Vec3 {
        if (GameFlow.exploreSpawn === 'center') return new Vec3(0, -40, 0);
        const edge: Record<string, Vec3> = {
            'to-n': new Vec3(0, -480, 0),
            'to-s': new Vec3(0, 480, 0),
            'to-e': new Vec3(-480, 0, 0),
            'to-w': new Vec3(480, 0, 0),
            'to-center-from-n': new Vec3(0, 480, 0),
            'to-center-from-s': new Vec3(0, -480, 0),
            'to-center-from-e': new Vec3(480, 0, 0),
            'to-center-from-w': new Vec3(-480, 0, 0),
        };
        if (this._spawnKey && edge[this._spawnKey]) return edge[this._spawnKey];
        return new Vec3(0, -80, 0);
    }

    private async _loadZone(zone: ZoneId, keepPlayer: boolean): Promise<void> {
        this._zone = zone;
        GameFlow.exploreZone = zone;
        if (!this._map) return;

        for (const item of this._pois) {
            if (item.node && item.node.isValid) item.node.destroy();
        }
        this._pois = [];
        for (const m of this._mobs) {
            if (m.node && m.node.isValid) m.node.destroy();
        }
        this._mobs = [];
        this._mobTimer = 6 + Math.random() * 6;

        if (this._ground && this._ground.isValid) this._ground.destroy();
        this._ground = await addSprite(this._map, 'Ground', ZONE_ART[zone], this._mapW, this._mapH, 0, 80);
        this._ground.setSiblingIndex(0);

        const stageId = GameFlow.currentStageId;
        for (const poi of ZONE_POIS[zone]) {
            if (SaveManager.isPoiDone(stageId, poi.id)) continue;
            const icon = poi.icon || this._icon(poi);
            const size = poi.type === 'rescue' ? 100 : poi.type === 'clue' ? 92 : 76;
            const node = await addSprite(this._map, poi.id, icon, size, size, poi.x, poi.y, 0.5, 0);
            onTap(node, () => {
                if (this._paused || this._enteringCastle) return;
                const found = this._pois.find((p) => p.poi.id === poi.id);
                if (found) this._interact(found);
            });
            this._pois.push({ poi, node });
        }

        // 本关先开放：北泉水可进守关（收集线索后更稳；演示期进北区即刷入口）
        if (this._zone === 'n' || this._allClues() || SaveManager.data.flags[`castle_opened_${GameFlow.currentStageId}`]) {
            await this._ensureGate();
        }

        if (keepPlayer && this._player) {
            const pos = this._spawnPos();
            this._player.setPosition(pos.x, pos.y, 0);
            const dragon = this._map.getChildByName('Dragon');
            if (dragon) dragon.setPosition(pos.x - 70, pos.y + 36, 0);
        }
    }

    private async _enterZone(next: ZoneId, spawnKey: string): Promise<void> {
        if (next === this._zone) return;
        this._spawnKey = spawnKey;
        await this._loadZone(next, true);
        this._centerOnPlayer();
    }

    private _checkZoneExits(): void {
        if (!this._player) return;
        const { x, y } = this._player.position;
        const edge = 560;
        if (this._zone === 'center') {
            if (y > edge) void this._enterZone('n', 'to-n');
            else if (y < -edge) void this._enterZone('s', 'to-s');
            else if (x > edge) void this._enterZone('e', 'to-e');
            else if (x < -edge) void this._enterZone('w', 'to-w');
            return;
        }
        if (this._zone === 'n' && y < -edge) void this._enterZone('center', 'to-center-from-n');
        if (this._zone === 's' && y > edge) void this._enterZone('center', 'to-center-from-s');
        if (this._zone === 'e' && x < -edge) void this._enterZone('center', 'to-center-from-e');
        if (this._zone === 'w' && x > edge) void this._enterZone('center', 'to-center-from-w');
    }

    private _icon(poi: ZonePoi): string {
        if (poi.type === 'rescue') {
            const hid = poi.payload && String(poi.payload.heroId);
            return (hid && Art.heroes[hid]) || Art.heroes.hero_dun;
        }
        if (poi.type === 'clue') return Art.wind;
        if (poi.type === 'material') {
            const item = poi.payload && String(poi.payload.item);
            if (item === 'ore') return Art.ore;
            if (item === 'herb') return Art.herb;
            return Art.wood;
        }
        if (poi.type === 'gear') return Art.gear.sword;
        if (poi.type === 'gate') return Art.totem;
        return Art.totem;
    }

    private _centerOnPlayer(): void {
        if (!this._player || !this._map) return;
        // 镜头跟角色：预览框 750×1334 只露出大方图的一窗
        this._map.setPosition(-this._player.position.x, -this._player.position.y + 40, 0);
    }

    private _checkPois(): void {
        if (!this._player) return;
        const p = this._player.position;
        for (const item of this._pois) {
            const dx = item.node.position.x - p.x;
            const dy = item.node.position.y - p.y;
            if (dx * dx + dy * dy > 100 * 100) continue;
            this._interact(item);
            break;
        }
    }

    private _interact(item: { poi: ZonePoi; node: Node }): void {
        const poi = item.poi;
        const stageId = GameFlow.currentStageId;
        if (poi.type === 'gate') {
            this._enterCastle();
            return;
        }
        if (SaveManager.isPoiDone(stageId, poi.id)) return;
        SaveManager.markPoi(stageId, poi.id);
        item.node.destroy();
        this._pois = this._pois.filter((p) => p.poi.id !== poi.id);

        const inv = SaveManager.data.inventory;
        if (poi.type === 'rescue' && poi.payload && typeof poi.payload.heroId === 'string') {
            SaveManager.rescueHero(String(poi.payload.heroId), ConfigDB.db.heroes.rosterCap);
        } else if (poi.type === 'material') {
            const kind = poi.payload && String(poi.payload.item);
            const amount = (poi.payload && Number(poi.payload.amount)) || 1;
            if (kind === 'wood') inv.wood += amount;
            if (kind === 'ore') inv.ore += amount;
            if (kind === 'herb') inv.herb += amount;
            SaveManager.write();
        } else if (poi.type === 'gear') {
            const gear = poi.payload && String(poi.payload.gear);
            SaveManager.data.meta.equipmentLevel = Math.max(1, SaveManager.data.meta.equipmentLevel + 1);
            if (gear) SaveManager.data.flags[`gear_${gear}`] = true;
            SaveManager.write();
        } else if (poi.type === 'clue') {
            const stage = ConfigDB.stage(stageId);
            if (stage) SaveManager.addClue(`${stage.clueId}_${poi.id}`);
            if (this._allClues()) void this._ensureGate();
        }
    }

    private _clueCount(): number {
        return CLUE_IDS.filter((id) => SaveManager.isPoiDone(GameFlow.currentStageId, id)).length;
    }

    private _allClues(): boolean {
        return this._clueCount() >= CLUE_IDS.length;
    }

    /**
     * 线索齐 → 在关卡指定位置刷守关入口（热区画在图上）：
     * 幻雾迷津 = 东区山峰；紫电云崖 = 北区。
     */
    private async _ensureGate(): Promise<void> {
        if (!this._map) return;
        const stageId = GameFlow.currentStageId;
        const gate = CASTLE_GATES[stageId] || CASTLE_GATES.stage_01_fog_valley;
        if (!this._gateSpawned) {
            SaveManager.data.flags[`castle_opened_${stageId}`] = true;
            SaveManager.addClue(ConfigDB.stage(stageId)?.clueId || 'clue_01');
            SaveManager.write();
            this._gateSpawned = true;
        }

        // 当前：最北泉水附近开守关
        if (this._zone !== gate.zone) return;
        if (this._pois.some((p) => p.poi.type === 'gate')) return;

        const poi: ZonePoi = {
            id: `poi_gate_${stageId}`,
            type: 'gate',
            name: '守关入口',
            x: gate.x,
            y: gate.y,
            icon: Art.totem,
        };
        const node = await addSprite(this._map, poi.id, Art.totem, 120, 120, poi.x, poi.y, 0.5, 0);
        const ring = new Node('GateRing');
        ring.addComponent(UITransform).setContentSize(140, 140);
        const g = ring.addComponent(Graphics);
        g.strokeColor = new Color(236, 196, 90, 200);
        g.lineWidth = 4;
        g.circle(0, 0, 58);
        g.stroke();
        node.addChild(ring);
        onTap(node, () => {
            if (this._paused || this._enteringCastle) return;
            this._enterCastle();
        });
        this._pois.push({ poi, node });
    }

    private _enterCastle(): void {
        if (this._enteringCastle) return;
        this._enteringCastle = true;
        this._closeOverlay();
        GameFlow.exploreSpawn = 'center';
        GameFlow.exploreZone = 'center';
        GameFlow.startCastle();
    }

    // -------------------------------------------------------------- 偶发小怪
    private _tickMobSpawn(dt: number): void {
        if (this._paused || this._enteringCastle || !this._map || !this._player) return;
        if (this._mobs.length >= 2) return;
        this._mobTimer -= dt;
        if (this._mobTimer > 0) return;
        this._mobTimer = 10 + Math.random() * 10;
        const p = this._player.position;
        const ang = Math.random() * Math.PI * 2;
        const dist = 220 + Math.random() * 180;
        const x = p.x + Math.cos(ang) * dist;
        const y = p.y + Math.sin(ang) * dist;
        const path = MOB_ART[Math.floor(Math.random() * MOB_ART.length)];
        void addSprite(this._map, 'Mob', path, 72, 72, x, y, 0.5, 0).then((n) => {
            this._mobs.push({ node: n, hp: 2 });
        });
    }

    private _checkMobs(dt: number): void {
        if (!this._player || !this._map) return;
        const p = this._player.position;
        const keep: { node: Node; hp: number }[] = [];
        for (const m of this._mobs) {
            if (!m.node || !m.node.isValid) continue;
            const mp = m.node.position;
            // 小怪缓缓靠近
            const dx = p.x - mp.x;
            const dy = p.y - mp.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            if (len < 70) {
                m.hp -= 1;
                this._stamina = Math.max(0, this._stamina - 8);
                if (m.hp <= 0) {
                    m.node.destroy();
                    continue;
                }
            } else {
                const sp = 55 * dt;
                m.node.setPosition(mp.x + (dx / len) * sp, mp.y + (dy / len) * sp, 0);
            }
            keep.push(m);
        }
        this._mobs = keep;
    }

    // ------------------------------------------------------------------ HUD
    /** 图2脚印：750×1334，独立浮层，勿压扁 */
    private async _buildHud(): Promise<void> {
        await addSprite(this.node, 'AvatarHud', Art.hud.avatarBar, 371, 123, -168, 577);
        await addSprite(this.node, 'MiniMap', Art.hud.compass, 173, 184, 271, 551);

        const pause = await addSprite(this.node, 'Pause', Art.hud.pause, 78, 81, -305, 440);
        onTap(pause, () => void this._openPause());
        addHit(this.node, 'HitPause', 90, 90, -305, 440, () => void this._openPause());

        const quest = await addSprite(this.node, 'QuestBtn', Art.hud.taskBtn, 122, 79, 295, 262);
        onTap(quest, () => void this._openPanel(Art.hud.taskPanel, 480, 616));
        addHit(this.node, 'HitQuest', 130, 90, 295, 262, () => void this._openPanel(Art.hud.taskPanel, 480, 616));

        const bag = await addSprite(this.node, 'BagBtn', Art.hud.bagBtn, 118, 76, 296, 164);
        onTap(bag, () => void this._openPanel(Art.hud.bagPanel, 470, 610));
        addHit(this.node, 'HitBag', 126, 88, 296, 164, () => void this._openPanel(Art.hud.bagPanel, 470, 610));
    }

    /** 浮层面板（非整页压扁效果图）+ 透明热区关闭 */
    private async _openPanel(path: string, w: number, h: number): Promise<void> {
        this._closeOverlay();
        const page = new Node('Overlay');
        page.addComponent(UITransform).setContentSize(750, 1334);
        this.node.addChild(page);
        this._overlay = page;

        const v = new Node('Veil');
        v.addComponent(UITransform).setContentSize(750, 1334);
        const g = v.addComponent(Graphics);
        g.fillColor = new Color(0, 0, 0, 140);
        g.rect(-375, -667, 750, 1334);
        g.fill();
        page.addChild(v);
        addHit(page, 'HitClose', 750, 1334, 0, 0, () => this._closeOverlay());

        await addSprite(page, 'Panel', path, w, h, 0, 40);
        // 右上返回热区（画在面板角上）
        addHit(page, 'HitBack', 96, 96, w * 0.38, h * 0.42 + 40, () => this._closeOverlay());
        this._paused = true;
        this._dir.set(0, 0, 0);
    }

    private async _openPause(): Promise<void> {
        this._closeOverlay();
        const page = new Node('Overlay');
        page.addComponent(UITransform).setContentSize(750, 1334);
        this.node.addChild(page);
        this._overlay = page;
        await addSprite(page, 'Art', Art.popup.pause, 750, 1334, 0, 0);
        addHit(page, 'HitExit', 270, 100, -128, 28, () => GameFlow.openHome());
        addHit(page, 'HitResume', 270, 100, 128, 28, () => this._closeOverlay());
        this._paused = true;
        this._dir.set(0, 0, 0);
    }

    private _closeOverlay(): void {
        if (this._overlay && this._overlay.isValid) this._overlay.destroy();
        this._overlay = null;
        this._paused = false;
    }

    // -------------------------------------------------------------- 摇杆
    private _buildJoystick(): void {
        const pad = new Node('Joystick');
        pad.addComponent(UITransform).setContentSize(210, 210);
        pad.setPosition(0, -430, 0);
        const g = pad.addComponent(Graphics);
        g.fillColor = new Color(18, 32, 30, 110);
        g.circle(0, 0, 88);
        g.fill();
        g.strokeColor = new Color(232, 196, 122, 150);
        g.lineWidth = 2;
        g.circle(0, 0, 88);
        g.stroke();
        const knob = new Node('Knob');
        knob.addComponent(UITransform).setContentSize(72, 72);
        const kg = knob.addComponent(Graphics);
        kg.fillColor = new Color(168, 214, 196, 210);
        kg.circle(0, 0, 31);
        kg.fill();
        pad.addChild(knob);
        this.node.addChild(pad);
        this._joyKnob = knob;

        const radius = 72;
        pad.on(Node.EventType.TOUCH_START, () => {
            this._dir.set(0, 0, 0);
            if (this._joyKnob) this._joyKnob.setPosition(0, 0, 0);
        }, this);
        pad.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (!this._joyKnob || this._paused) return;
            const d = e.getUIDelta();
            if (!d) return;
            const cur = this._joyKnob.position;
            let x = cur.x + d.x;
            let y = cur.y + d.y;
            const len = Math.sqrt(x * x + y * y) || 1;
            const clamped = Math.min(len, radius);
            x = (x / len) * clamped;
            y = (y / len) * clamped;
            this._joyKnob.setPosition(x, y, 0);
            this._dir.set(x / radius, y / radius, 0);
        }, this);
        const end = () => {
            this._dir.set(0, 0, 0);
            if (this._joyKnob) this._joyKnob.setPosition(0, 0, 0);
        };
        pad.on(Node.EventType.TOUCH_END, end, this);
        pad.on(Node.EventType.TOUCH_CANCEL, end, this);
    }
}
