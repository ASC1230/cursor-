import { _decorator, Color, Component, EventTouch, Node, Sprite, SpriteFrame, UITransform } from 'cc';
import { Art } from './ArtPaths';
import { addHit, addLabel, addPanel, addSprite, addTextButton, DIM, fillBg, GOLD, loadFrame, onTap, ORANGE, PAPER } from './UiKit';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow, MetaPage } from '../core/GameFlow';
import { SaveManager } from '../core/SaveManager';

const { ccclass } = _decorator;
const WOOD = new Color(92, 56, 32, 230);
const CREAM = new Color(244, 228, 196, 235);
const INK = new Color(48, 36, 28, 255);

export async function buildMeta(canvas: Node): Promise<void> {
    const page = GameFlow.metaPage;
    const bgPath =
        page === 'shop' ? Art.pages.shop :
        page === 'spirit' ? Art.pages.spirit :
        page === 'eggs' ? Art.pages.eggs :
        page === 'role' ? Art.pages.role :
        page === 'forge' ? Art.pages.forge :
        page === 'collection' ? Art.pages.collection :
        page === 'mount' ? Art.pages.mount :
        page === 'weapon' ? Art.pages.weapon :
        page === 'totem' ? Art.pages.totem :
        page === 'skin' ? Art.pages.skin :
        '';

    if (bgPath) {
        await addSprite(canvas, 'Bg', bgPath, 750, 1334, 0, 0);
    } else {
        fillBg(canvas, new Color(28, 48, 46, 255));
        await addSprite(canvas, 'BgSoft', Art.homeBg, 750, 1334, 0, 0);
        if (page === 'quest') await buildQuestOverlay(canvas);
        else if (page === 'achieve') await buildAchieveOverlay(canvas);
        else if (page === 'evolve') await buildEvolveOverlay(canvas);
        else await buildCodexOverlay(canvas);
    }

    const inv = SaveManager.data.inventory;
    addLabel(canvas, 'HudGold', `金 ${inv.gold}   ◆ ${inv.gems}`, 20, GOLD, 80, 610, 360, 28, true);

    addHit(canvas, 'Back', 120, 80, -300, 610, () => GameFlow.openHome());
    addHit(canvas, 'NavMap', 140, 90, -240, -620, () => GameFlow.openHome());
    addHit(canvas, 'NavSpirit', 140, 90, -80, -620, () => GameFlow.openMeta(page === 'spirit' ? 'eggs' : 'spirit'));
    addHit(canvas, 'NavRole', 140, 90, 80, -620, () => GameFlow.openMeta('role'));
    addHit(canvas, 'NavShop', 140, 90, 240, -620, () => GameFlow.openMeta('shop'));

    if (page === 'shop') {
        addHit(canvas, 'BuyGold1', 200, 160, -180, -80, () => buyGold(500, 0));
        addHit(canvas, 'BuyGold2', 200, 160, 20, -80, () => buyGold(10000, 2));
        addHit(canvas, 'BuyGold3', 200, 160, 220, -80, () => buyGold(32000, 6));
        addHit(canvas, 'BuyGem', 560, 280, 0, 220, () => buyGems(60));
    }
    if (page === 'spirit') {
        addHit(canvas, 'ToEggs', 180, 60, 80, 500, () => GameFlow.openMeta('eggs'));
    }
    if (page === 'eggs') {
        addHit(canvas, 'ToSpirit', 180, 60, -80, 500, () => GameFlow.openMeta('spirit'));
        addHit(canvas, 'Hatch', 280, 70, 0, 40, () => hatchEgg());
    }
    if (page === 'role') {
        addHit(canvas, 'Weapon', 110, 90, -310, 360, () => GameFlow.openMeta('weapon'));
        addHit(canvas, 'Spirit', 110, 90, -310, 240, () => GameFlow.openMeta('spirit'));
        addHit(canvas, 'Mount', 110, 90, -310, 120, () => GameFlow.openMeta('mount'));
        addHit(canvas, 'Skin', 110, 90, -310, 0, () => GameFlow.openMeta('skin'));
        addHit(canvas, 'Totem', 110, 90, 310, 240, () => GameFlow.openMeta('totem'));
        addHit(canvas, 'Col', 110, 90, 310, 120, () => GameFlow.openMeta('collection'));
        addHit(canvas, 'Forge', 200, 70, 0, -40, () => GameFlow.openMeta('forge'));
    }
}

function buyGold(amount: number, gemCost: number): void {
    const inv = SaveManager.data.inventory;
    if (gemCost > 0 && inv.gems < gemCost) return;
    inv.gems -= gemCost;
    inv.gold += amount;
    SaveManager.write();
}

function buyGems(amount: number): void {
    SaveManager.data.inventory.gems += amount;
    SaveManager.write();
}

function hatchEgg(): void {
    const m = SaveManager.data.meta;
    m.eggProgress = Math.min(100, m.eggProgress + 12);
    if (m.eggProgress >= 100) {
        m.pets.push('spirit_' + (m.pets.length + 1));
        m.eggProgress = 0;
    }
    SaveManager.write();
}

async function buildQuestOverlay(canvas: Node): Promise<void> {
    addPanel(canvas, 'Card', 680, 820, 0, 40, WOOD, GOLD);
    addLabel(canvas, 'Title', '第一章任务', 36, GOLD, 0, 420, 600, 50, true);
    const stage = ConfigDB.stage(GameFlow.currentStageId) || ConfigDB.stageByIndex(1);
    const lines = stage
        ? stage.quests.map((q) => q.desc)
        : ['采集材料', '救出伙伴', '完成守关', '取得线索'];
    lines.forEach((t, i) => {
        addLabel(canvas, `q${i}`, `${i + 1}.  ${t}`, 22, PAPER, 0, 300 - i * 70, 620, 40, false);
    });
    addLabel(canvas, 'Tip', '流程：首页开始冒险 → 地图采集救人 → 守关 → 结算奖励', 18, GOLD, 0, -280, 620, 48, false);
}

async function buildAchieveOverlay(canvas: Node): Promise<void> {
    addPanel(canvas, 'Card', 680, 820, 0, 40, WOOD, GOLD);
    addLabel(canvas, 'Title', '成就', 36, GOLD, 0, 420, 600, 50, true);
    const d = SaveManager.data;
    const items = [
        [`初入雾谷`, d.flags.clear_stage_01_fog_valley ? '已完成' : '未完成'],
        [`救出伙伴  ${d.roster.length}/6`, d.roster.length ? '进行中' : '未开始'],
        [`线索  ${d.clues.length}/6`, d.clues.length ? '进行中' : '未开始'],
        [`宝物  ${d.inventory.treasures}`, d.inventory.treasures ? '已发现' : '未发现'],
        [`等级  ${d.level}`, '拾音者成长'],
    ];
    items.forEach((row, i) => {
        addLabel(canvas, `a${i}`, `${row[0]}    ${row[1]}`, 22, PAPER, 0, 280 - i * 70, 620, 40, false);
    });
}

async function buildEvolveOverlay(canvas: Node): Promise<void> {
    addPanel(canvas, 'Card', 680, 820, 0, 40, WOOD, GOLD);
    addLabel(canvas, 'Title', '进化 / 锻造', 36, GOLD, 0, 420, 600, 50, true);
    const inv = SaveManager.data.inventory;
    addLabel(canvas, 'Mat', `木材 ${inv.wood}   矿石 ${inv.ore}   灵草 ${inv.herb}   宝物 ${inv.treasures}`, 22, PAPER, 0, 300, 640, 40, false);
    addLabel(canvas, 'Tip', '消耗材料可提升装备等级，守关会更稳。', 20, GOLD, 0, 230, 620, 40, false);
    addTextButton(canvas, 'Up', '锻造 +1 装备', 320, 72, 0, 80, () => {
        if (inv.wood >= 12 && inv.ore >= 8) {
            inv.wood -= 12;
            inv.ore -= 8;
            SaveManager.data.meta.equipmentLevel += 1;
            SaveManager.write();
        }
    });
    addLabel(canvas, 'Lv', `当前装备等级  ${SaveManager.data.meta.equipmentLevel}`, 22, PAPER, 0, -20, 500, 36, false);
}

async function buildCodexOverlay(canvas: Node): Promise<void> {
    addPanel(canvas, 'Card', 680, 900, 0, 20, WOOD, GOLD);
    addLabel(canvas, 'Title', '瞳翼线索', 36, GOLD, 0, 420, 600, 50, true);
    await addSprite(canvas, 'Sheet', Art.clues, 520, 280, 0, 220);
    const clues = ConfigDB.db.stages.clues;
    clues.forEach((c, i) => {
        const got = SaveManager.data.clues.indexOf(c.id) >= 0;
        addLabel(canvas, c.id, `${c.numeral}  ${got ? c.text : '尚未取得'}`, 18, got ? GOLD : DIM, 0, 40 - i * 52, 640, 48, false);
    });
}

export async function buildResult(canvas: Node): Promise<void> {
    fillBg(canvas, new Color(22, 44, 42, 255));
    await addSprite(canvas, 'BgSoft', Art.homeBg, 750, 1334, 0, 0);
    const win = GameFlow.lastBattleWon;
    const stage = ConfigDB.stage(GameFlow.currentStageId);
    const loot = GameFlow.lastLoot;
    addPanel(canvas, 'Card', 640, 720, 0, 40, WOOD, GOLD);
    addLabel(canvas, 'Title', win ? '守关成功' : '守关失败', 44, GOLD, 0, 320, 600, 60, true);
    addLabel(
        canvas,
        'Sub',
        win
            ? `${stage ? stage.name : ''} 的门还在。奖励已带回家园。`
            : '门还在，只是这次没守住。奖励减半，可回地图再练。',
        22,
        PAPER,
        0,
        250,
        560,
        80,
        false,
    );
    if (loot) {
        const lines = [
            `金币  +${loot.gold}`,
            `宝石  +${loot.gems}`,
            `经验  +${loot.exp}`,
            `木材  +${loot.wood}   矿石 +${loot.ore}   灵草 +${loot.herb}`,
            loot.treasures ? `珍惜材料  +${loot.treasures}` : '珍惜材料  —',
        ];
        lines.forEach((t, i) => addLabel(canvas, `r${i}`, t, 22, GOLD, 0, 140 - i * 42, 560, 36, false));
    }
    if (win) {
        const stages = ConfigDB.db.stages.stages;
        const idx = stages.findIndex((s) => s.id === GameFlow.currentStageId);
        const next = idx >= 0 ? stages[idx + 1] : undefined;
        addTextButton(canvas, 'Home', '返回首页', 360, 80, 0, -280, () => GameFlow.openHome());
        addLabel(
            canvas,
            'Hint',
            next ? `已解锁下一章：${next.name}（首页左右滑动）` : '全部岛屿已通关，风又干净了',
            18,
            PAPER,
            0,
            -360,
            560,
            28,
            false,
        );
    } else {
        addTextButton(canvas, 'Again', '回冒险地图', 360, 80, 0, -240, () => GameFlow.startExplore());
        addTextButton(canvas, 'Home', '返回首页', 360, 80, 0, -340, () => GameFlow.openHome(), new Color(92, 56, 32, 255));
        addLabel(canvas, 'Hint', '可继续采集材料，去首页锻造后再闯', 18, PAPER, 0, -420, 560, 28, false);
    }
}

export async function buildHome(canvas: Node): Promise<void> {
    if (!canvas.getComponent(HomeController)) {
        canvas.addComponent(HomeController);
    }
}

export async function buildWorldMap(canvas: Node): Promise<void> {
    GameFlow.startAdventure();
    void canvas;
}

@ccclass('HomeController')
export class HomeController extends Component {
    private _index = 0;
    private _island: Node | null = null;
    private _nameLabel: ReturnType<typeof addLabel> | null = null;
    private _lockLabel: ReturnType<typeof addLabel> | null = null;
    private _powerLabel: ReturnType<typeof addLabel> | null = null;
    private _goldLabel: ReturnType<typeof addLabel> | null = null;
    private _touchX = 0;
    private _useMock = false;

    async start() {
        const bakedTitle = this.node.getChildByName('Title');
        if (bakedTitle) bakedTitle.active = false;

        const stages = ConfigDB.db.stages.stages;
        this._index = Math.max(0, stages.findIndex((s) => s.id === GameFlow.currentStageId));
        if (this._index < 0) this._index = 0;

        const mock = await loadFrame(Art.pages.home);
        this._useMock = !!mock;
        await this._bindBackground(mock);

        if (this._useMock) {
            await this._buildMockHome();
        } else {
            await this._buildFallbackHome();
        }
        this._refresh();
    }

    private async _bindBackground(mock: SpriteFrame | null): Promise<void> {
        const baked = this.node.getChildByName('Bg');
        const frame = mock || (await loadFrame(Art.homeBg));
        if (baked) {
            const sp = baked.getComponent(Sprite);
            const ui = baked.getComponent(UITransform);
            if (ui) ui.setContentSize(750, 1334);
            if (sp && frame) {
                sp.sizeMode = Sprite.SizeMode.CUSTOM;
                sp.spriteFrame = frame;
            }
            return;
        }
        await addSprite(this.node, 'Bg', mock ? Art.pages.home : Art.homeBg, 750, 1334, 0, 0);
    }

    private async _buildMockHome(): Promise<void> {
        const d = SaveManager.data;
        addLabel(this.node, 'NameLive', d.playerName, 22, GOLD, -40, 608, 180, 28, true);
        addLabel(this.node, 'LvLive', `Lv.${d.level}`, 18, PAPER, 70, 575, 90, 24, true);
        this._goldLabel = addLabel(this.node, 'GoldLive', String(d.inventory.gold), 20, GOLD, 40, 608, 90, 24, true);
        addLabel(this.node, 'GemLive', `◆${d.inventory.gems}`, 18, new Color(120, 190, 255, 255), 200, 575, 80, 24, true);

        addHit(this.node, 'HitSet', 72, 72, 312, 585, () => GameFlow.openMeta('codex'));
        addHit(this.node, 'HitQuest', 108, 108, -312, 400, () => GameFlow.openMeta('quest'));
        addHit(this.node, 'HitAchieve', 108, 108, -312, 268, () => GameFlow.openMeta('achieve'));
        addHit(this.node, 'HitEvolve', 108, 108, -312, 136, () => GameFlow.openMeta('evolve'));
        addHit(this.node, 'HitShop', 108, 108, 312, 400, () => GameFlow.openMeta('shop'));
        addHit(this.node, 'HitRole', 108, 108, 312, 268, () => GameFlow.openMeta('role'));
        addHit(this.node, 'HitCodex', 108, 108, 312, 136, () => GameFlow.openMeta('codex'));

        const islandHit = addHit(this.node, 'IslandSwipe', 520, 400, 0, 110, () => undefined);
        islandHit.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            this._touchX = e.getUILocation().x;
        }, this);
        islandHit.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            const dx = e.getUILocation().x - this._touchX;
            if (dx > 70) this._move(-1);
            else if (dx < -70) this._move(1);
        }, this);

        addLabel(this.node, 'Prev', '〈', 56, GOLD, -300, 110, 70, 70, true);
        addLabel(this.node, 'Next', '〉', 56, GOLD, 300, 110, 70, 70, true);
        onTap(this.node.getChildByName('Prev')!, () => this._move(-1));
        onTap(this.node.getChildByName('Next')!, () => this._move(1));

        const namePlate = addPanel(this.node, 'NamePlate', 280, 96, 0, 108, new Color(40, 28, 18, 150), GOLD);
        this._nameLabel = addLabel(namePlate, 'StageName', '', 24, GOLD, 0, 14, 260, 36, true);
        this._lockLabel = addLabel(namePlate, 'LockHint', '', 16, PAPER, 0, -22, 260, 28, false);

        this._powerLabel = addLabel(this.node, 'PowerLive', `战力 ${SaveManager.power()}`, 24, INK, 0, -168, 360, 36, true);

        addHit(this.node, 'HitGo', 520, 100, 0, -358, () => this._go());
        addHit(this.node, 'NavMap', 150, 96, -270, -605, () => undefined);
        addHit(this.node, 'NavSpirit', 150, 96, -80, -605, () => GameFlow.openMeta('spirit'));
        addHit(this.node, 'NavRole', 150, 96, 80, -605, () => GameFlow.openMeta('role'));
        addHit(this.node, 'NavShop', 150, 96, 250, -605, () => GameFlow.openMeta('shop'));
    }

    private async _buildFallbackHome(): Promise<void> {
        const d = SaveManager.data;
        const bar = addPanel(this.node, 'TopBar', 700, 92, 0, 590, WOOD, GOLD);
        await addSprite(bar, 'Av', Art.avatar, 72, 72, -300, 0);
        addLabel(bar, 'Name', d.playerName, 26, GOLD, -160, 14, 200, 32, true);
        addLabel(bar, 'Lv', `Lv.${d.level}`, 18, PAPER, -160, -18, 120, 24, false);
        await addSprite(bar, 'G', Art.gold, 36, 36, 80, 8);
        this._goldLabel = addLabel(bar, 'Gold', String(d.inventory.gold), 22, GOLD, 150, 8, 100, 28, true);
        addLabel(bar, 'Gem', `◆ ${d.inventory.gems}`, 20, new Color(120, 190, 255, 255), 250, 8, 90, 28, true);
        const gear = await addSprite(bar, 'Set', Art.settings, 48, 48, 310, 0);
        onTap(gear, () => GameFlow.openMeta('codex'));

        await this._side('任务', Art.task, -310, 380, 'quest');
        await this._side('成就', Art.shard, -310, 250, 'achieve');
        await this._side('进化', Art.herb, -310, 120, 'evolve');
        await this._side('钱店', Art.bag, 310, 380, 'shop');
        await this._side('角色', Art.navRole, 310, 250, 'role');
        await this._side('图谱', Art.clues, 310, 120, 'codex');

        const islandHit = addHit(this.node, 'IslandSwipe', 520, 420, 0, 80, () => undefined);
        islandHit.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            this._touchX = e.getUILocation().x;
        }, this);
        islandHit.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            const dx = e.getUILocation().x - this._touchX;
            if (dx > 70) this._move(-1);
            else if (dx < -70) this._move(1);
        }, this);

        this._island = await addSprite(this.node, 'Island', Art.islands[this._index], 420, 360, 0, 110);
        addLabel(this.node, 'Prev', '〈', 48, GOLD, -300, 90, 60, 60, true);
        addLabel(this.node, 'Next', '〉', 48, GOLD, 300, 90, 60, 60, true);
        onTap(this.node.getChildByName('Prev')!, () => this._move(-1));
        onTap(this.node.getChildByName('Next')!, () => this._move(1));
        this._nameLabel = addLabel(this.node, 'StageName', '', 28, GOLD, 0, -70, 480, 40, true);
        this._lockLabel = addLabel(this.node, 'LockHint', '', 20, ORANGE, 0, -110, 500, 32, false);

        const team = addPanel(this.node, 'Team', 680, 210, 0, -280, CREAM, GOLD);
        this._powerLabel = addLabel(team, 'Power', `战力 ${SaveManager.power()}`, 24, INK, 0, 70, 400, 36, true);
        const roster = d.roster.length ? d.roster.slice(0, 5) : ['hero_tuantuan'];
        for (let i = 0; i < 5; i++) {
            const x = -220 + i * 110;
            const id = roster[i];
            if (id && Art.heroes[id]) {
                const n = await addSprite(team, `H${i}`, Art.heroes[id], 84, 84, x, -10);
                if (!d.roster.length) n.setScale(0.85, 0.85, 1);
                const hero = ConfigDB.hero(id);
                addLabel(team, `Hn${i}`, hero ? hero.shortName : '', 16, INK, x, -62, 90, 24, false);
            } else {
                addPanel(team, `empty${i}`, 76, 76, x, -10, new Color(180, 160, 130, 160), GOLD);
                addLabel(team, `e${i}`, '+', 28, DIM, x, -10, 40, 40, true);
            }
        }

        addTextButton(this.node, 'Go', '开始冒险', 420, 86, 0, -460, () => this._go());
        await this._nav(Art.navMap, '地图', -240, -610, () => undefined, true);
        await this._nav(Art.navSpirit, '精灵', -80, -610, () => GameFlow.openMeta('spirit'));
        await this._nav(Art.navRole, '角色', 80, -610, () => GameFlow.openMeta('role'));
        await this._nav(Art.navShop, '商店', 240, -610, () => GameFlow.openMeta('shop'));
    }

    private async _side(text: string, icon: string, x: number, y: number, page: MetaPage): Promise<void> {
        const n = addPanel(this.node, text, 96, 96, x, y, WOOD, GOLD);
        await addSprite(n, 'i', icon, 48, 48, 0, 12);
        addLabel(n, 't', text, 18, GOLD, 0, -32, 90, 24, true);
        onTap(n, () => GameFlow.openMeta(page));
    }

    private async _nav(icon: string, text: string, x: number, y: number, cb: () => void, current = false): Promise<void> {
        const n = addPanel(this.node, `nav_${text}`, 120, 88, x, y, current ? new Color(140, 88, 40, 240) : WOOD, GOLD);
        await addSprite(n, 'i', icon, 44, 44, 0, 10);
        addLabel(n, 't', text, 16, GOLD, 0, -28, 100, 22, true);
        if (!current) onTap(n, cb);
    }

    private _stages() {
        return ConfigDB.db.stages.stages;
    }

    private _move(dir: number): void {
        const stages = this._stages();
        this._index = (this._index + dir + stages.length) % stages.length;
        this._refresh();
    }

    private _unlocked(): boolean {
        const stages = this._stages();
        const stage = stages[this._index];
        const prev = stages[this._index - 1];
        return SaveManager.stageUnlocked(stage.index, prev && prev.id);
    }

    private _refresh(): void {
        const stages = this._stages();
        const stage = stages[this._index];
        GameFlow.currentStageId = stage.id;
        const unlocked = this._unlocked();
        if (this._island) {
            const sp = this._island.getComponent(Sprite);
            void loadFrame(Art.islands[this._index]).then((frame) => {
                if (sp && frame) sp.spriteFrame = frame;
            });
        }
        if (this._nameLabel) {
            this._nameLabel.string = `章节${this._cn(stage.act)}  ${stage.name}\n关卡${stage.act}-${stage.index}`;
        }
        if (this._lockLabel) {
            this._lockLabel.string = unlocked ? '左右滑动切换关卡' : '通关上一章后解锁';
            this._lockLabel.color = unlocked ? PAPER : ORANGE;
        }
        if (this._powerLabel) this._powerLabel.string = `战力 ${SaveManager.power()}`;
        if (this._goldLabel) this._goldLabel.string = String(SaveManager.data.inventory.gold);
    }

    private _go(): void {
        if (!this._unlocked()) {
            if (this._lockLabel) this._lockLabel.string = '这一关还锁着，先把上一章走完';
            return;
        }
        GameFlow.currentStageId = this._stages()[this._index].id;
        GameFlow.startAdventure();
    }

    private _cn(n: number): string {
        return ['', '一', '二', '三', '四', '五', '六'][n] || String(n);
    }
}
