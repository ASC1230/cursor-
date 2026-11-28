import { _decorator, Color, Component, Graphics, Node, UITransform } from 'cc';
import { Art } from '../ui/ArtPaths';
import { addLabel, addPanel, addSprite, GOLD, onTap, ORANGE, PAPER } from '../ui/UiKit';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow } from '../core/GameFlow';
import { SaveManager } from '../core/SaveManager';
import { WaveDef } from '../data/GameTypes';

const { ccclass } = _decorator;
const WOOD = new Color(92, 56, 32, 230);

interface Creep {
    node: Node;
    hp: number;
    speed: number;
    dmg: number;
    gold: number;
    boss: boolean;
}

@ccclass('CastleBattleController')
export class CastleBattleController extends Component {
    private _hp = 100;
    private _maxHp = 100;
    private _waveIndex = 0;
    private _waves: WaveDef[] = [];
    private _spawnQueue: { path: string; hp: number; speed: number; dmg: number; gold: number; boss: boolean; wait: number }[] = [];
    private _wait = 0.6;
    private _creeps: Creep[] = [];
    private _ended = false;
    private _hpLabel: ReturnType<typeof addLabel> | null = null;
    private _waveLabel: ReturnType<typeof addLabel> | null = null;
    private _tip: ReturnType<typeof addLabel> | null = null;
    private _units: { x: number; y: number }[] = [];

    async start() {
        const stage = ConfigDB.stage(GameFlow.currentStageId);
        this._maxHp = (stage ? stage.castleHp : 100) + SaveManager.data.meta.equipmentLevel * 10;
        this._hp = this._maxHp;
        const castle = stage ? ConfigDB.encounter(stage.castleEncounterId) : undefined;
        const boss = stage ? ConfigDB.encounter(stage.bossEncounterId) : undefined;
        const minionWaves = castle ? castle.waves.slice(0, 3) : [];
        const bossWave = boss ? boss.waves.filter((w) => w.isBoss).slice(-1) : [];
        this._waves = minionWaves.concat(bossWave);
        if (!this._waves.length) {
            this._waves = [{ index: 1, interval: 1, goldReward: 20, isBoss: true, groups: [{ enemyId: 'enemy_spike_hunter', count: 1, spawnDelay: 0.2 }] }];
        }

        await addSprite(this.node, 'Ground', Art.grass, 750, 1334, 0, 0);
        await addSprite(this.node, 'Keep', Art.keep, 220, 150, 0, -520);

        addPanel(this.node, 'Top', 700, 80, 0, 610, WOOD, GOLD);
        this._waveLabel = addLabel(this.node, 'Wave', '', 22, GOLD, -40, 622, 420, 32, true);
        this._hpLabel = addLabel(this.node, 'HP', '', 20, ORANGE, 0, 540, 500, 28, true);
        const close = addPanel(this.node, 'Close', 64, 64, 320, 610, WOOD, GOLD);
        addLabel(close, 't', '×', 32, ORANGE, 0, 2, 40, 40, true);
        onTap(close, () => GameFlow.startExplore());

        this._tip = addLabel(this.node, 'Tip', '野怪从上往下冲。点格子召唤拦截，守住下方古门。', 18, PAPER, 0, 500, 680, 28, false);

        for (let i = 0; i < 20; i++) {
            const col = i % 4;
            const row = Math.floor(i / 4);
            const x = (col - 1.5) * 100;
            const y = 200 - row * 90;
            const cell = new Node(`Cell_${i}`);
            cell.addComponent(UITransform).setContentSize(88, 78);
            const g = cell.addComponent(Graphics);
            g.strokeColor = new Color(232, 196, 122, 140);
            g.lineWidth = 2;
            g.rect(-40, -32, 80, 64);
            g.stroke();
            cell.setPosition(x, y, 0);
            this.node.addChild(cell);
            onTap(cell, () => this._place(x, y, cell));
        }

        this._queueWave();
        this._refresh();
    }

    update(dt: number) {
        if (this._ended) return;
        this._wait -= dt;
        if (this._wait <= 0 && this._spawnQueue.length) {
            const next = this._spawnQueue.shift()!;
            this._wait = next.wait;
            void this._spawn(next);
        } else if (!this._spawnQueue.length && !this._creeps.length && this._waveIndex >= this._waves.length) {
            this._ended = true;
            GameFlow.battleWin();
            return;
        } else if (!this._spawnQueue.length && !this._creeps.length && this._waveIndex < this._waves.length) {
            this._queueWave();
        }

        const remain: Creep[] = [];
        for (const c of this._creeps) {
            if (!c.node.isValid) continue;
            const p = c.node.position;
            let hp = c.hp;
            for (const u of this._units) {
                const dx = p.x - u.x;
                const dy = p.y - u.y;
                if (dx * dx + dy * dy < 70 * 70) hp -= 28 * dt;
            }
            const ny = p.y - c.speed * dt;
            c.node.setPosition(p.x, ny, 0);
            if (hp <= 0) {
                SaveManager.data.inventory.gold += c.gold;
                SaveManager.write();
                if (this._tip) this._tip.string = c.boss ? '首领倒下了！' : `击退野怪  金币+${c.gold}`;
                c.node.destroy();
                continue;
            }
            c.hp = hp;
            if (ny < -470) {
                this._hp = Math.max(0, this._hp - c.dmg);
                c.node.destroy();
                this._refresh();
                if (this._hp <= 0) {
                    this._ended = true;
                    GameFlow.battleFail();
                    return;
                }
                continue;
            }
            remain.push(c);
        }
        this._creeps = remain;
    }

    private _queueWave(): void {
        const wave = this._waves[this._waveIndex];
        if (!wave) return;
        this._waveIndex += 1;
        if (this._tip) this._tip.string = wave.isBoss ? '首领出现了！挡住它！' : `第 ${this._waveIndex} 波正在接近`;
        const lanes = [-180, -60, 60, 180];
        let delay = 0.2;
        for (const group of wave.groups) {
            const enemy = ConfigDB.enemy(group.enemyId);
            const path = Art.enemies[group.enemyId] || Art.spike;
            for (let i = 0; i < group.count; i++) {
                this._spawnQueue.push({
                    path,
                    hp: enemy ? enemy.hp : 40,
                    speed: 70 + (enemy ? enemy.speed * 8 : 20),
                    dmg: enemy ? enemy.castleDamage : 5,
                    gold: Array.isArray(enemy?.dropGold) ? enemy!.dropGold[0] : (enemy?.dropGold || 4),
                    boss: wave.isBoss && i === 0 && group.enemyId.indexOf('boss') < 0 ? !!enemy && enemy.kind === 'boss' : wave.isBoss && i === 0,
                    wait: delay,
                });
                delay = group.spawnDelay || 0.5;
            }
        }
        this._wait = 0.4;
        this._refresh();
        void lanes;
    }

    private async _spawn(spec: { path: string; hp: number; speed: number; dmg: number; gold: number; boss: boolean; wait: number }): Promise<void> {
        const lane = [-180, -60, 60, 180][Math.floor(Math.random() * 4)];
        const size = spec.boss ? 140 : 78;
        const node = await addSprite(this.node, 'Creep', spec.path, size, size, lane, 480);
        this._creeps.push({ node, hp: spec.hp, speed: spec.speed, dmg: spec.dmg, gold: spec.gold, boss: spec.boss });
    }

    private _place(x: number, y: number, cell: Node): void {
        if (cell.getChildByName('Unit')) return;
        const roster = SaveManager.data.roster;
        const heroId = roster[this._units.length % Math.max(1, roster.length)] || 'hero_tuantuan';
        const path = Art.heroes[heroId] || Art.heroes.hero_tuantuan;
        void addSprite(cell, 'Unit', path, 70, 70, 0, 0);
        this._units.push({ x, y });
        if (this._tip) this._tip.string = '伙伴已上阵，拦截向下冲的野怪';
    }

    private _refresh(): void {
        const total = this._waves.length;
        const cur = Math.min(this._waveIndex, total);
        const lastBoss = this._waves[this._waves.length - 1] && this._waves[this._waves.length - 1].isBoss;
        if (this._waveLabel) {
            this._waveLabel.string = lastBoss && cur >= total ? '首领战' : `波次  ${cur}/${total}`;
        }
        if (this._hpLabel) this._hpLabel.string = `古门耐久  ${this._hp} / ${this._maxHp}`;
    }
}
