import { _decorator, Component, EventTouch, Node, Sprite, SpriteFrame, UITransform } from 'cc';
import { Art } from './ArtPaths';
import { addHit, addSprite, loadFrame } from './UiKit';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow, MetaPage } from '../core/GameFlow';
import { SaveManager } from '../core/SaveManager';

const { ccclass } = _decorator;

/**
 * 整页美术一图到底；代码只铺透明热区。
 * 守关数字例外见 CastleBattleController。
 */

function clearDynamic(canvas: Node): void {
    const keep = new Set(['Camera']);
    for (const child of [...canvas.children]) {
        if (keep.has(child.name)) continue;
        // 保留场景自带 Bg，其它动态节点清掉，避免旧热区挡点击
        if (child.name === 'Bg' && child.getComponent(Sprite)) continue;
        child.destroy();
    }
}

export async function buildMeta(canvas: Node): Promise<void> {
    clearDynamic(canvas);

    const page = GameFlow.metaPage;
    const path = META_ART[page] || Art.pages.spirit;

    // 复用或新建整页背景
    let bg = canvas.getChildByName('Bg');
    if (bg) {
        const ui = bg.getComponent(UITransform);
        if (ui) ui.setContentSize(750, 1334);
        const sp = bg.getComponent(Sprite);
        const frame = await loadFrame(path);
        if (sp && frame) {
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.spriteFrame = frame;
        }
    } else {
        bg = await addSprite(canvas, 'Bg', path, 750, 1334, 0, 0);
    }

    // 左上返回：角色子页回角色，其余回地图首页
    addHit(canvas, 'HitBack', 140, 120, -300, 580, () => {
        const back = GameFlow.metaReturn;
        if (back && back !== 'home') GameFlow.openMeta(back, 'home');
        else GameFlow.openHome();
    });

    if (page === 'spirit' || page === 'eggs') {
        addHit(canvas, 'HitSwitch', 160, 90, 250, 560, () =>
            GameFlow.openMeta(page === 'spirit' ? 'eggs' : 'spirit'),
        );
    }

    // 角色页 131_v21：左 武器/灵宠/坐骑/皮肤，右 图腾/藏品/材料/线索；返回回角色页
    if (page === 'role') {
        const left: { y: number; to: MetaPage }[] = [
            { y: 420, to: 'weapon' },
            { y: 261, to: 'pet' },
            { y: 117, to: 'mount' },
            { y: -37, to: 'skin' },
        ];
        const right: { y: number; to: MetaPage }[] = [
            { y: 420, to: 'totem' },
            { y: 261, to: 'collection' },
            { y: 117, to: 'forge' },
            { y: -37, to: 'clue' },
        ];
        left.forEach((it, i) =>
            addHit(canvas, `RoleL${i}`, 120, 120, -284, it.y, () => GameFlow.openMeta(it.to, 'role')),
        );
        right.forEach((it, i) =>
            addHit(canvas, `RoleR${i}`, 120, 120, 282, it.y, () => GameFlow.openMeta(it.to, 'role')),
        );
    }

    if (page === 'shop') {
        addHit(canvas, 'HitBuy1', 200, 180, -170, -60, () => buyGold(500, 0));
        addHit(canvas, 'HitBuy2', 200, 180, 30, -60, () => buyGold(10000, 2));
        addHit(canvas, 'HitBuy3', 200, 180, 220, -60, () => buyGold(32000, 6));
    }

    // 底栏：地图=首页；当前栏目再点一次回地图
    addBottomNav(canvas);
}

const BOTTOM_NAV: { x: number; page: MetaPage | null }[] = [
    { x: -278, page: null },
    { x: -95, page: 'spirit' },
    { x: 92, page: 'role' },
    { x: 280, page: 'shop' },
];

function addBottomNav(canvas: Node): void {
    BOTTOM_NAV.forEach((it, i) => {
        addHit(canvas, `Tab${i}`, 150, 120, it.x, -585, () => {
            if (!it.page || GameFlow.metaPage === it.page) GameFlow.openHome();
            else GameFlow.openMeta(it.page, 'home');
        });
    });
}

const META_ART: Partial<Record<MetaPage, string>> = {
    spirit: Art.pages.spirit,
    eggs: Art.pages.eggs,
    role: Art.pages.role,
    shop: Art.pages.shop,
    forge: Art.pages.forge,
    weapon: Art.pages.weapon,
    mount: Art.pages.mount,
    totem: Art.pages.totem,
    collection: Art.pages.collection,
    skin: Art.pages.skin,
    pet: Art.pages.pet,
    clue: Art.pages.clue,
    quest: Art.pages.totem,
    achieve: Art.pages.collection,
    evolve: Art.pages.forge,
    codex: Art.pages.spirit,
};

function buyGold(amount: number, gemCost: number): void {
    const inv = SaveManager.data.inventory;
    if (gemCost > 0 && inv.gems < gemCost) return;
    inv.gems -= gemCost;
    inv.gold += amount;
    SaveManager.write();
}

const RESULT_BTNS = {
    win: {
        left: { x: -151, y: -512, w: 238, h: 88 },
        right: { x: 140, y: -505, w: 280, h: 92 },
    },
    fail: {
        left: { x: -147, y: -547, w: 230, h: 78 },
        right: { x: 148, y: -546, w: 232, h: 86 },
    },
};

export async function buildResult(canvas: Node): Promise<void> {
    clearDynamic(canvas);
    const win = GameFlow.lastBattleWon;
    await addSprite(canvas, 'Bg', win ? Art.result.win : Art.result.fail, 750, 1334, 0, 0);

    const b = win ? RESULT_BTNS.win : RESULT_BTNS.fail;
    addHit(canvas, 'HitDouble', b.left.w, b.left.h, b.left.x, b.left.y, () => {
        if (win && !GameFlow.rewardGranted) return;
        SaveManager.data.inventory.gold += 120;
        SaveManager.write();
        GameFlow.openHome();
    });
    addHit(canvas, 'HitBack', b.right.w, b.right.h, b.right.x, b.right.y, () => GameFlow.openHome());
}

export async function buildHome(canvas: Node): Promise<void> {
    let home = canvas.getComponent(HomeController);
    if (!home) home = canvas.addComponent(HomeController);
    await home.start();
}

export async function buildWorldMap(canvas: Node): Promise<void> {
    GameFlow.startAdventure();
    void canvas;
}

const HOME_LEFT = [
    { y: 232, page: 'mount' as MetaPage },
    { y: 51, page: 'spirit' as MetaPage },
    { y: -134, page: 'eggs' as MetaPage },
];
const HOME_RIGHT = [
    { y: 232, page: 'totem' as MetaPage },
    { y: 51, page: 'role' as MetaPage },
    { y: -134, page: 'shop' as MetaPage },
];
const HOME_NAV = [
    { x: -278, page: null as MetaPage | null },
    { x: -95, page: 'spirit' as MetaPage },
    { x: 92, page: 'role' as MetaPage },
    { x: 280, page: 'shop' as MetaPage },
];
const HOME_GO = { x: 0, y: -360, w: 520, h: 120 };

@ccclass('HomeController')
export class HomeController extends Component {
    private _index = 0;
    private _bg: Node | null = null;
    private _useMock = false;
    private _touchX = 0;
    private _inited = false;

    async start(): Promise<void> {
        if (this._inited) return;
        this._inited = true;

        for (const name of ['Title', 'EnterGame', 'Sub']) {
            const baked = this.node.getChildByName(name);
            if (baked) baked.active = false;
        }
        // 清掉上次残留热区（同场景反复挂组件时）
        for (const child of [...this.node.children]) {
            if (/^(Side|Nav|Hit|Swipe)/.test(child.name)) child.destroy();
        }

        const stages = ConfigDB.db.stages.stages;
        this._index = Math.max(0, stages.findIndex((s) => s.id === GameFlow.currentStageId));
        if (this._index < 0) this._index = 0;

        const pagePath = Art.stagePages[this._index] || Art.pages.home;
        const frame = (await loadFrame(pagePath)) || (await loadFrame(Art.pages.home));
        this._useMock = !!frame;
        await this._bindBackground(frame);
        this._buildHits();
        this._refresh();
    }

    private async _bindBackground(frame: SpriteFrame | null): Promise<void> {
        const baked = this.node.getChildByName('Bg');
        if (baked) {
            const sp = baked.getComponent(Sprite);
            const ui = baked.getComponent(UITransform);
            if (ui) ui.setContentSize(750, 1334);
            if (sp && frame) {
                sp.sizeMode = Sprite.SizeMode.CUSTOM;
                sp.spriteFrame = frame;
            }
            this._bg = baked;
            return;
        }
        this._bg = await addSprite(this.node, 'Bg', Art.pages.home, 750, 1334, 0, 0);
        const sp = this._bg.getComponent(Sprite);
        if (sp && frame) {
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.spriteFrame = frame;
        }
    }

    private _buildHits(): void {
        // 先铺中间滑动区，再铺侧钮/导航，避免 Swipe 抢走侧边点击
        const swipe = addHit(this.node, 'Swipe', 400, 400, 0, 100, () => undefined);
        swipe.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            const loc = e && e.getUILocation && e.getUILocation();
            this._touchX = loc ? loc.x : 0;
        }, this);
        swipe.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            const loc = e && e.getUILocation && e.getUILocation();
            if (!loc) return;
            const dx = loc.x - this._touchX;
            if (dx > 70) this._move(-1);
            else if (dx < -70) this._move(1);
        }, this);

        HOME_LEFT.forEach((it, i) =>
            addHit(this.node, `SideL${i}`, 104, 104, -272, it.y, () => GameFlow.openMeta(it.page)),
        );
        HOME_RIGHT.forEach((it, i) =>
            addHit(this.node, `SideR${i}`, 104, 104, 272, it.y, () => GameFlow.openMeta(it.page)),
        );
        HOME_NAV.forEach((it, i) => {
            if (!it.page) return;
            addHit(this.node, `Nav${i}`, 150, 130, it.x, -585, () => GameFlow.openMeta(it.page!));
        });
        addHit(this.node, 'HitGo', HOME_GO.w, HOME_GO.h, HOME_GO.x, HOME_GO.y, () => this._go());
        addHit(this.node, 'HitLeft', 100, 280, -330, 100, () => this._move(-1));
        addHit(this.node, 'HitRight', 100, 280, 330, 100, () => this._move(1));
    }

    private _stages() {
        return ConfigDB.db.stages.stages;
    }

    private _move(dir: number): void {
        const stages = this._stages();
        const next = this._index + dir;
        if (next < 0 || next >= stages.length) return;
        this._index = next;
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
        if (this._useMock) {
            const path = Art.stagePages[this._index] || Art.pages.home;
            void loadFrame(path).then((frame) => {
                const sp = this._bg && this._bg.getComponent(Sprite);
                if (sp && frame) {
                    sp.sizeMode = Sprite.SizeMode.CUSTOM;
                    sp.spriteFrame = frame;
                }
            });
        }
    }

    private _go(): void {
        if (!this._unlocked()) return;
        GameFlow.currentStageId = this._stages()[this._index].id;
        GameFlow.startAdventure();
    }
}
