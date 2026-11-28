import {
    _decorator,
    Color,
    Component,
    EventTouch,
    Graphics,
    Node,
    UITransform,
    Vec3,
} from 'cc';
import { Art } from '../ui/ArtPaths';
import { addLabel, addPanel, addSprite, addTextButton, GOLD, onTap, ORANGE, PAPER } from '../ui/UiKit';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow } from '../core/GameFlow';
import { SaveManager } from '../core/SaveManager';
import { MapPoi } from '../data/GameTypes';

const { ccclass } = _decorator;
const WOOD = new Color(92, 56, 32, 220);

@ccclass('ExploreController')
export class ExploreController extends Component {
    private _map: Node | null = null;
    private _player: Node | null = null;
    private _dir = new Vec3();
    private _pois: { poi: MapPoi; node: Node }[] = [];
    private _quest: ReturnType<typeof addLabel> | null = null;
    private _toast: ReturnType<typeof addLabel> | null = null;
    private _joy = { knob: null as Node | null };
    private _paused = false;

    async start() {
        const stage = ConfigDB.stage(GameFlow.currentStageId);
        const map = stage ? ConfigDB.mapByStage(stage.id) : undefined;
        this._map = new Node('MapRoot');
        this.node.addChild(this._map);
        await addSprite(this._map, 'Ground', Art.grass, 1600, 1800, 0, 80);
        await addSprite(this._map, 'FogEdge', Art.fog, 1400, 900, 0, 420);

        const spawn = map ? map.pois.find((p) => p.type === 'spawn') : null;
        const start = spawn && map ? this._tileToLocal(spawn.tile, map.width, map.height) : new Vec3(0, -280, 0);
        this._player = await addSprite(this._map, 'Player', Art.child, 110, 140, start.x, start.y);
        await addSprite(this._map, 'Dragon', Art.dragon, 78, 78, start.x - 70, start.y + 36);

        if (map) {
            for (const poi of map.pois) {
                if (poi.type === 'spawn' || poi.type === 'hub') continue;
                const pos = this._tileToLocal(poi.tile, map.width, map.height);
                const icon = this._icon(poi);
                const node = await addSprite(this._map, poi.id, icon, 68, 68, pos.x, pos.y);
                if (SaveManager.isPoiDone(GameFlow.currentStageId, poi.id)) node.setScale(0.7, 0.7, 1);
                addLabel(node, 'n', poi.name, 14, GOLD, 0, -46, 140, 22, false);
                onTap(node, () => {
                    if (this._paused) return;
                    if (SaveManager.isPoiDone(GameFlow.currentStageId, poi.id)) return;
                    const found = this._pois.find((p) => p.poi.id === poi.id);
                    if (found) this._interact(found);
                });
                this._pois.push({ poi, node });
            }
        }

        addPanel(this.node, 'Top', 700, 88, 0, 610, WOOD, GOLD);
        addLabel(this.node, 'Title', stage ? stage.name : '冒险', 26, GOLD, -80, 622, 360, 36, true);
        const pause = addPanel(this.node, 'Pause', 64, 64, 250, 610, WOOD, GOLD);
        addLabel(pause, 't', 'Ⅱ', 26, GOLD, 0, 0, 40, 40, true);
        onTap(pause, () => this._togglePause());
        const close = addPanel(this.node, 'Close', 64, 64, 325, 610, WOOD, GOLD);
        addLabel(close, 't', '×', 32, ORANGE, 0, 2, 40, 40, true);
        onTap(close, () => GameFlow.openHome());

        const questBox = addPanel(this.node, 'QuestBox', 420, 90, -80, -560, WOOD, GOLD);
        this._quest = addLabel(questBox, 'Q', '', 20, PAPER, 0, 0, 400, 80, false);
        this._toast = addLabel(this.node, 'Toast', '摇杆走动，靠近闪光点采集 / 救人 / 开箱', 18, GOLD, 0, 540, 680, 32, false);

        addTextButton(this.node, 'Defend', '开始守关', 200, 64, 250, -560, () => this._tryCastle());
        this._buildJoystick();
        this._centerOnPlayer();
        this._refreshQuest();
    }

    update(dt: number) {
        if (!this._player || !this._map || this._paused) return;
        if (this._dir.lengthSqr() > 0.01) {
            const p = this._player.position;
            const nx = Math.max(-700, Math.min(700, p.x + this._dir.x * 300 * dt));
            const ny = Math.max(-800, Math.min(800, p.y + this._dir.y * 300 * dt));
            this._player.setPosition(nx, ny, 0);
            const dragon = this._map.getChildByName('Dragon');
            if (dragon) dragon.setPosition(nx - 70, ny + 36, 0);
            this._centerOnPlayer();
            this._checkPois();
        }
    }

    private _icon(poi: MapPoi): string {
        if (poi.type === 'rescue') return Art.heroes.hero_tuantuan;
        if (poi.type === 'clue') return Art.wind;
        if (poi.type === 'treasure') return Art.bag;
        if (poi.type === 'material') {
            const item = poi.payload && String(poi.payload.item);
            if (item === 'ore') return Art.ore;
            if (item === 'herb') return Art.herb;
            return Art.wood;
        }
        if (poi.type === 'castle' || poi.type === 'gate') return Art.gate;
        if (poi.type === 'nest') return Art.spike;
        return Art.totem;
    }

    private _centerOnPlayer(): void {
        if (!this._player || !this._map) return;
        this._map.setPosition(-this._player.position.x, -this._player.position.y + 20, 0);
    }

    private _tileToLocal(tile: [number, number], w: number, h: number): Vec3 {
        return new Vec3((tile[0] / w - 0.5) * 1300, (0.5 - tile[1] / h) * 1500, 0);
    }

    private _checkPois(): void {
        if (!this._player) return;
        const p = this._player.position;
        for (const item of this._pois) {
            const dx = item.node.position.x - p.x;
            const dy = item.node.position.y - p.y;
            if (dx * dx + dy * dy > 88 * 88) continue;
            if (SaveManager.isPoiDone(GameFlow.currentStageId, item.poi.id)) continue;
            this._interact(item);
            break;
        }
    }

    private _interact(item: { poi: MapPoi; node: Node }): void {
        const poi = item.poi;
        const stageId = GameFlow.currentStageId;
        SaveManager.markPoi(stageId, poi.id);
        item.node.setScale(0.7, 0.7, 1);
        const inv = SaveManager.data.inventory;
        if (poi.type === 'rescue' && poi.payload && typeof poi.payload.heroId === 'string') {
            SaveManager.rescueHero(poi.payload.heroId, ConfigDB.db.heroes.rosterCap);
            const hero = ConfigDB.hero(poi.payload.heroId);
            this._say(hero ? `救出了 ${hero.shortName}！可以开始守关` : '救出了伙伴！可以开始守关');
        } else if (poi.type === 'material') {
            const kind = poi.payload && String(poi.payload.item);
            const amount = (poi.payload && Number(poi.payload.amount)) || 8;
            if (kind === 'wood') inv.wood += amount;
            if (kind === 'ore') inv.ore += amount;
            if (kind === 'herb') inv.herb += amount;
            SaveManager.write();
            this._say(`采集 ${kind === 'ore' ? '矿石' : kind === 'herb' ? '灵草' : '木材'} +${amount}`);
        } else if (poi.type === 'treasure') {
            inv.treasures += 1;
            inv.gold += 20;
            SaveManager.write();
            this._say('打开宝箱，获得珍惜材料');
        } else if (poi.type === 'clue') {
            const stage = ConfigDB.stage(stageId);
            if (stage) SaveManager.addClue(`${stage.clueId}_${poi.id}`);
            this._say(`读到风纹：${poi.name}`);
            this._tryCompleteClue(stageId);
        } else if (poi.type === 'spirit') {
            const petId = poi.payload && String(poi.payload.petId);
            if (petId && SaveManager.data.meta.pets.indexOf(petId) < 0) {
                SaveManager.data.meta.pets.push(petId);
                SaveManager.write();
            }
            this._say('林中精灵愿意同行');
        } else if (poi.type === 'castle') {
            this._say('古门就在前面，可以开始守关');
        } else if (poi.type === 'nest') {
            this._say('兽巢有首领，先把城堡守住');
        }
        this._refreshQuest();
    }

    private _refreshQuest(): void {
        const stage = ConfigDB.stage(GameFlow.currentStageId);
        const map = stage ? ConfigDB.mapByStage(stage.id) : undefined;
        if (!this._quest || !map) return;
        const done = (t: string) => map.pois.filter((p) => p.type === t && SaveManager.isPoiDone(stage!.id, p.id)).length;
        const need = (t: string) => map.pois.filter((p) => p.type === t).length;
        const rescued = done('rescue');
        const needRescue = Math.max(1, need('rescue'));
        this._quest.string =
            `救人 ${rescued}/${needRescue}   材料 ${done('material')}/${Math.max(1, need('material'))}\n` +
            `线索 ${done('clue')}/${Math.max(1, need('clue'))}   宝物 ${done('treasure')}/${Math.max(1, need('treasure'))}` +
            (rescued >= needRescue ? '\n已可开始守关 →' : '');
    }

    private _tryCastle(): void {
        const stage = ConfigDB.stage(GameFlow.currentStageId);
        const map = stage ? ConfigDB.mapByStage(stage.id) : undefined;
        const rescued = map ? map.pois.some((p) => p.type === 'rescue' && SaveManager.isPoiDone(stage!.id, p.id)) : false;
        const needRescue = map ? map.pois.some((p) => p.type === 'rescue') : false;
        if (needRescue && !rescued) {
            this._say('先把倒下的伙伴救起来，再去守关');
            return;
        }
        GameFlow.startCastle();
    }

    private _say(text: string): void {
        if (this._toast) this._toast.string = text;
    }

    private _tryCompleteClue(stageId: string): void {
        const stage = ConfigDB.stage(stageId);
        const map = stage ? ConfigDB.mapByStage(stage.id) : undefined;
        if (!stage || !map) return;
        const clues = map.pois.filter((p) => p.type === 'clue');
        if (!clues.length) return;
        const all = clues.every((p) => SaveManager.isPoiDone(stageId, p.id));
        if (all) {
            SaveManager.addClue(stage.clueId);
            this._say('这一章的瞳翼线索已经拼齐');
        }
    }

    private _togglePause(): void {
        this._paused = !this._paused;
        this._dir.set(0, 0, 0);
        const old = this.node.getChildByName('PauseMenu');
        if (old) old.destroy();
        if (!this._paused) {
            this._say('继续冒险');
            return;
        }
        const menu = addPanel(this.node, 'PauseMenu', 520, 360, 0, 40, WOOD, GOLD);
        addLabel(menu, 't', '冒险暂停', 32, GOLD, 0, 110, 400, 40, true);
        addLabel(menu, 's', '可以回首页，或留在地图上继续采集。', 18, PAPER, 0, 50, 460, 48, false);
        addTextButton(menu, 'Resume', '继续冒险', 320, 64, 0, -20, () => this._togglePause());
        addTextButton(menu, 'Home', '返回首页', 320, 64, 0, -110, () => GameFlow.openHome());
        this._say('已暂停。可返回首页');
    }

    private _buildJoystick(): void {
        const pad = new Node('Joystick');
        pad.addComponent(UITransform).setContentSize(180, 180);
        pad.setPosition(-250, -430, 0);
        const g = pad.addComponent(Graphics);
        g.fillColor = new Color(20, 36, 34, 150);
        g.circle(0, 0, 80);
        g.fill();
        g.strokeColor = new Color(232, 196, 122, 180);
        g.circle(0, 0, 80);
        g.stroke();
        const knob = new Node('Knob');
        knob.addComponent(UITransform).setContentSize(70, 70);
        const kg = knob.addComponent(Graphics);
        kg.fillColor = new Color(168, 214, 196, 220);
        kg.circle(0, 0, 28);
        kg.fill();
        pad.addChild(knob);
        this.node.addChild(pad);
        this._joy.knob = knob;
        const radius = 70;
        pad.on(Node.EventType.TOUCH_START, () => {
            this._dir.set(0, 0, 0);
            if (this._joy.knob) this._joy.knob.setPosition(0, 0, 0);
        }, this);
        pad.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (!this._joy.knob) return;
            const d = e.getUIDelta();
            const cur = this._joy.knob.position;
            let x = cur.x + d.x;
            let y = cur.y + d.y;
            const len = Math.sqrt(x * x + y * y) || 1;
            const clamped = Math.min(len, radius);
            x = (x / len) * clamped;
            y = (y / len) * clamped;
            this._joy.knob.setPosition(x, y, 0);
            this._dir.set(x / radius, y / radius, 0);
        }, this);
        const end = () => {
            this._dir.set(0, 0, 0);
            if (this._joy.knob) this._joy.knob.setPosition(0, 0, 0);
        };
        pad.on(Node.EventType.TOUCH_END, end, this);
        pad.on(Node.EventType.TOUCH_CANCEL, end, this);
    }
}
