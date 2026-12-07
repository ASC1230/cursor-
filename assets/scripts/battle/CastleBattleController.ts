import { _decorator, Color, Component, Graphics, Node, UITransform, Vec3 } from 'cc';
import { Art } from '../ui/ArtPaths';
import { addHit, addLabel, addSprite, PAPER } from '../ui/UiKit';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow } from '../core/GameFlow';
import { SaveManager } from '../core/SaveManager';

const { ccclass } = _decorator;

/** 后排召唤：7 个菱形石砖 */
const TILE_Y = -215;
const TILE_X = [-236, -157, -79, 0, 79, 157, 236];

const FRONT_SLOTS = [
    { x: -225, y: -322 },
    { x: -141, y: -318 },
    { x: 138, y: -322 },
    { x: 220, y: -325 },
];

const HERO_POS = new Vec3(-6, -330, 0);

/** 图3 烘焙 UI 上的热区 */
const PAUSE_POS = { x: -323, y: 533 };
const STATS_POS = { x: -326, y: 441 };
const AVATAR_POS = { x: 318, y: 516 };
const HORN_POS = { x: -305, y: -414 };
const DRUM_POS = { x: 302, y: -412 };
const ENHANCE_PILL = { x: -158, y: -515, w: 210, h: 62 };
const SUMMON_PILL = { x: 153, y: -515, w: 210, h: 62 };

const DEF_LEFT = -171;
const DEF_W = 360;
const DEF_Y = -586;
const DEF_H = 16;

const CREEP_TOP = 660;
const CREEP_STOP = -150;
const BOSS_STOP = -40;
const UNIT_RANGE = 190;

interface Creep {
    node: Node;
    hp: number;
    maxHp: number;
    speed: number;
    dmg: number;
    boss: boolean;
    stopY: number;
    size: number;
}

interface Unit {
    node: Node;
    x: number;
    y: number;
    dps: number;
}

interface Walker {
    node: Node;
    from: Vec3;
    to: Vec3;
    t: number;
    dur: number;
}

@ccclass('CastleBattleController')
export class CastleBattleController extends Component {
    private _maxDefense = 850;
    private _defense = 850;
    private _waveIndex = 0;
    private _waveTotal = 3;
    private _creeps: Creep[] = [];
    private _units: Unit[] = [];
    private _walkers: Walker[] = [];
    private _nextTile = 0;
    private _buff = 1;
    private _ended = false;
    private _paused = false;
    private _bossPhase = false;
    private _boss: Creep | null = null;
    private _spawnLeft = 0;
    private _spawnTimer = 1.0;
    private _waveTimer = 2.4;
    private _waveLabel: ReturnType<typeof addLabel> | null = null;
    private _defLabel: ReturnType<typeof addLabel> | null = null;
    private _defFill: Node | null = null;
    private _bossBar: Node | null = null;
    private _bossSegs: Node[] = [];
    private _pauseVeil: Node | null = null;
    private _inited = false;

    async start(): Promise<void> {
        if (this._inited) return;
        this._inited = true;

        const stage = ConfigDB.stage(GameFlow.currentStageId);
        this._maxDefense = (stage ? stage.castleHp : 100) * 8 + SaveManager.data.meta.equipmentLevel * 40;
        this._defense = this._maxDefense;

        // 图3：750×1334 空场整页（含烘焙 UI）
        const bg =
            GameFlow.currentStageId === 'stage_02_wind_corridor'
                ? Art.castleBg.purple
                : Art.castleBg.fog;
        await addSprite(this.node, 'Bg', bg, 750, 1334, 0, 0);

        this._buildDynamic();
        this._buildBossBar();
        await this._enterGarrison();
        this._buildHits();
        this._waveTimer = 1.6;
    }

    update(dt: number): void {
        if (this._ended || this._paused) return;
        try {
            this._tick(dt);
        } catch (e) {
            console.error('[Castle] tick error', e);
            this._ended = true;
            GameFlow.battleWin();
        }
    }

    private _buildHits(): void {
        addHit(this.node, 'HitPause', 86, 92, PAUSE_POS.x, PAUSE_POS.y, () => this._togglePause());
        addHit(this.node, 'HitStats', 86, 76, STATS_POS.x, STATS_POS.y, () => this._skipToBoss());
        addHit(this.node, 'HitAvatar', 86, 86, AVATAR_POS.x, AVATAR_POS.y, () => {
            if (this._ended) return;
            this._ended = true;
            GameFlow.openHome();
        });
        addHit(this.node, 'HitHorn', 100, 100, HORN_POS.x, HORN_POS.y, () => this._enhance());
        addHit(this.node, 'HitDrum', 100, 100, DRUM_POS.x, DRUM_POS.y, () => this._summon());
        addHit(this.node, 'HitEnhance', ENHANCE_PILL.w, ENHANCE_PILL.h, ENHANCE_PILL.x, ENHANCE_PILL.y, () =>
            this._enhance(),
        );
        addHit(this.node, 'HitSummon', SUMMON_PILL.w, SUMMON_PILL.h, SUMMON_PILL.x, SUMMON_PILL.y, () =>
            this._summon(),
        );
    }

    private _buildDynamic(): void {
        this._waveLabel = addLabel(this.node, 'WaveNum', '0/3', 20, PAPER, 42, 571, 74, 26, true);
        this._defLabel = addLabel(this.node, 'DefNum', '', 17, PAPER, 249, -588, 96, 22, true);

        const fill = new Node('DefFill');
        fill.addComponent(UITransform).setContentSize(DEF_W, DEF_H);
        const g = fill.addComponent(Graphics);
        g.fillColor = new Color(236, 176, 66, 255);
        g.rect(0, -DEF_H / 2, DEF_W, DEF_H);
        g.fill();
        const ui = fill.getComponent(UITransform);
        if (ui) ui.setAnchorPoint(0, 0.5);
        fill.setPosition(DEF_LEFT, DEF_Y, 0);
        this.node.addChild(fill);
        this._defFill = fill;
        this._refreshDefense();
    }

    private _refreshDefense(): void {
        const ratio = Math.max(0, Math.min(1, this._defense / this._maxDefense));
        if (this._defFill) {
            const ui = this._defFill.getComponent(UITransform);
            if (ui) ui.setContentSize(DEF_W * ratio, DEF_H);
            const g = this._defFill.getComponent(Graphics);
            if (g) {
                g.clear();
                g.fillColor = new Color(236, 176, 66, 255);
                g.rect(0, -DEF_H / 2, DEF_W * ratio, DEF_H);
                g.fill();
            }
        }
        if (this._defLabel) {
            this._defLabel.string = `${Math.max(0, Math.round(this._defense))}/${this._maxDefense}`;
        }
    }

    /** 图3 初始：前排精灵 + 主角上石台；图4 再召唤后排 */
    private async _enterGarrison(): Promise<void> {
        const hero = await addSprite(
            this.node, 'Hero', Art.playerDir.n, 128, 128, HERO_POS.x, HERO_POS.y - 130, 0.5, 0,
        );
        this._walkers.push({
            node: hero,
            from: new Vec3(HERO_POS.x, HERO_POS.y - 130, 0),
            to: HERO_POS.clone(),
            t: 0,
            dur: 0.9,
        });
        this._units.push({ node: hero, x: HERO_POS.x, y: HERO_POS.y, dps: 30 });

        const dragon = await addSprite(
            this.node, 'Dragon', Art.dragon, 52, 52, HERO_POS.x - 74, HERO_POS.y - 150, 0.5, 0,
        );
        this._walkers.push({
            node: dragon,
            from: new Vec3(HERO_POS.x - 74, HERO_POS.y - 150, 0),
            to: new Vec3(HERO_POS.x - 76, HERO_POS.y - 12, 0),
            t: -0.15,
            dur: 1.0,
        });

        const spirits = [
            Art.heroes.hero_tuantuan,
            Art.heroes.hero_dada,
            Art.heroes.hero_wengweng,
            Art.totem,
        ];
        for (let i = 0; i < FRONT_SLOTS.length; i++) {
            const slot = FRONT_SLOTS[i];
            const n = await addSprite(
                this.node, `Spirit_${i}`, spirits[i], 84, 84, slot.x, slot.y - 160, 0.5, 0,
            );
            this._walkers.push({
                node: n,
                from: new Vec3(slot.x, slot.y - 160, 0),
                to: new Vec3(slot.x, slot.y, 0),
                t: -0.25 - i * 0.18,
                dur: 0.75,
            });
            this._units.push({ node: n, x: slot.x, y: slot.y, dps: 18 });
        }
    }

    private _updateWalkers(dt: number): void {
        if (!this._walkers.length) return;
        const keep: Walker[] = [];
        for (const w of this._walkers) {
            if (!w.node || !w.node.isValid) continue;
            w.t += dt;
            if (w.t < 0) {
                keep.push(w);
                continue;
            }
            const k = Math.min(1, w.t / w.dur);
            w.node.setPosition(
                w.from.x + (w.to.x - w.from.x) * k,
                w.from.y + (w.to.y - w.from.y) * k,
                0,
            );
            if (k < 1) keep.push(w);
        }
        this._walkers = keep;
    }

    private _enhance(): void {
        if (this._ended) return;
        const inv = SaveManager.data.inventory;
        if (inv.gold >= 100) {
            inv.gold -= 100;
            SaveManager.write();
            this._buff = Math.min(2.6, this._buff + 0.3);
        } else {
            this._buff = Math.min(2.4, this._buff + 0.12);
        }
        for (const u of this._units) u.dps *= 1.06;
    }

    private _summon(): void {
        if (this._ended) return;
        if (this._nextTile >= TILE_X.length) return;
        const x = TILE_X[this._nextTile];
        const roster = SaveManager.data.roster;
        const heroId = roster[this._nextTile % Math.max(1, roster.length)] || 'hero_bengbeng';
        const path = Art.heroes[heroId] || Art.heroes.hero_bengbeng;
        const idx = this._nextTile;
        this._nextTile += 1;
        void addSprite(this.node, `Partner_${idx}`, path, 66, 66, x, TILE_Y - 170, 0.5, 0).then((n) => {
            this._walkers.push({
                node: n,
                from: new Vec3(x, TILE_Y - 170, 0),
                to: new Vec3(x, TILE_Y, 0),
                t: 0,
                dur: 0.6,
            });
            this._units.push({ node: n, x, y: TILE_Y, dps: 24 });
        });
    }

    private _togglePause(): void {
        if (this._ended) return;
        this._paused = !this._paused;
        if (!this._pauseVeil) {
            const veil = new Node('PauseVeil');
            veil.addComponent(UITransform).setContentSize(750, 1334);
            const g = veil.addComponent(Graphics);
            g.fillColor = new Color(0, 0, 0, 120);
            g.rect(-375, -667, 750, 1334);
            g.fill();
            this.node.addChild(veil);
            veil.on(Node.EventType.TOUCH_END, () => this._togglePause());
            this._pauseVeil = veil;
        }
        this._pauseVeil.active = this._paused;
        if (this._pauseVeil) this._pauseVeil.setSiblingIndex(this.node.children.length - 1);
    }

    private _skipToBoss(): void {
        if (this._ended || this._bossPhase) return;
        this._creeps.forEach((c) => c.node && c.node.isValid && c.node.destroy());
        this._creeps = [];
        this._spawnLeft = 0;
        this._waveIndex = this._waveTotal;
        if (this._waveLabel) this._waveLabel.string = `${this._waveTotal}/${this._waveTotal}`;
        this._bossPhase = true;
    }

    private _tick(dt: number): void {
        this._updateWalkers(dt);
        if (!this._bossPhase) {
            if (this._spawnLeft > 0) {
                this._spawnTimer -= dt;
                if (this._spawnTimer <= 0) {
                    this._spawnMinion();
                    this._spawnLeft -= 1;
                    this._spawnTimer = 0.9;
                }
            } else {
                this._waveTimer -= dt;
                if (this._waveTimer <= 0) {
                    if (this._waveIndex < this._waveTotal) this._startWave();
                    else if (this._creeps.length === 0) this._bossPhase = true;
                }
            }
        } else if (!this._boss) {
            this._spawnBoss();
        }
        this._updateCreeps(dt);
    }

    private _startWave(): void {
        this._waveIndex += 1;
        if (this._waveLabel) this._waveLabel.string = `${this._waveIndex}/${this._waveTotal}`;
        this._spawnLeft = 2 + this._waveIndex;
        this._spawnTimer = 0.2;
        this._waveTimer = 2.6;
    }

    private readonly _minionArt = [
        'art/enemies/mantis',
        'art/enemies/bat_king',
        'art/enemies/shell',
        'art/enemies/scorpion',
    ];

    private _spawnMinion(): void {
        const lane = [-170, -60, 60, 170][Math.floor(Math.random() * 4)];
        const path = this._minionArt[(this._waveIndex + Math.floor(Math.random() * 4)) % this._minionArt.length];
        const hp = 70 + this._waveIndex * 40;
        void addSprite(this.node, 'Creep', path, 76, 76, lane, CREEP_TOP, 0.5, 0).then((n) => {
            this._creeps.push({
                node: n,
                hp,
                maxHp: hp,
                speed: 40 + this._waveIndex * 6,
                dmg: 18 + this._waveIndex * 6,
                boss: false,
                stopY: CREEP_STOP,
                size: 76,
            });
        });
    }

    private _spawnBoss(): void {
        const hp = 1200 + SaveManager.data.meta.equipmentLevel * 60;
        void addSprite(this.node, 'Boss', Art.spike, 300, 300, 0, CREEP_TOP + 60, 0.5, 0).then((n) => {
            const boss: Creep = {
                node: n,
                hp,
                maxHp: hp,
                speed: 34,
                dmg: 90,
                boss: true,
                stopY: BOSS_STOP,
                size: 300,
            };
            this._boss = boss;
            this._creeps.push(boss);
            this._refreshBossBar();
        });
    }

    private _buildBossBar(): void {
        const bar = new Node('BossBar');
        bar.addComponent(UITransform).setContentSize(400, 24);
        bar.setPosition(0, 452, 0);
        const bg = bar.addComponent(Graphics);
        bg.fillColor = new Color(16, 14, 12, 150);
        bg.rect(-200, -8, 400, 16);
        bg.fill();
        this.node.addChild(bar);
        this._bossBar = bar;
        for (let i = 0; i < 10; i++) {
            const seg = new Node(`Seg_${i}`);
            seg.addComponent(UITransform).setContentSize(36, 12);
            const g = seg.addComponent(Graphics);
            g.fillColor = new Color(198, 54, 48, 255);
            g.rect(-18, -6, 36, 12);
            g.fill();
            seg.setPosition(-180 + i * 40, 0, 0);
            bar.addChild(seg);
            this._bossSegs.push(seg);
        }
        bar.active = false;
    }

    private _refreshBossBar(): void {
        if (!this._bossBar) return;
        this._bossBar.active = !!this._boss;
        if (!this._boss) return;
        const ratio = Math.max(0, this._boss.hp / this._boss.maxHp);
        const filled = Math.ceil(ratio * 10);
        this._bossSegs.forEach((seg, i) => {
            const g = seg.getComponent(Graphics);
            if (!g) return;
            g.clear();
            g.fillColor = i < filled ? new Color(198, 54, 48, 255) : new Color(58, 50, 46, 190);
            g.rect(-18, -6, 36, 12);
            g.fill();
        });
    }

    private _updateCreeps(dt: number): void {
        const keep: Creep[] = [];
        for (const c of this._creeps) {
            if (!c.node || !c.node.isValid) continue;
            const p = c.node.position;
            let hp = c.hp;
            for (const u of this._units) {
                const dx = p.x - u.x;
                const dy = p.y - u.y;
                if (dx * dx + dy * dy < UNIT_RANGE * UNIT_RANGE) hp -= u.dps * this._buff * dt;
            }
            if (hp <= 0) {
                c.node.destroy();
                if (c.boss) {
                    this._boss = null;
                    this._refreshBossBar();
                    this._win();
                    return;
                }
                continue;
            }
            c.hp = hp;
            if (c.boss) this._refreshBossBar();
            const ny = Math.max(c.stopY, p.y - c.speed * dt);
            c.node.setPosition(p.x, ny, 0);
            if (ny <= c.stopY + 0.5) {
                this._defense -= c.dmg * dt * 0.6;
                this._refreshDefense();
                if (this._defense <= 0) {
                    this._lose();
                    return;
                }
            }
            keep.push(c);
        }
        this._creeps = keep;
    }

    private _win(): void {
        if (this._ended) return;
        this._ended = true;
        GameFlow.battleWin();
    }

    private _lose(): void {
        if (this._ended) return;
        this._ended = true;
        GameFlow.battleFail();
    }
}
