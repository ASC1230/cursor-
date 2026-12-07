import {
    _decorator,
    Color,
    Component,
    ImageAsset,
    Label,
    Node,
    Overflow,
    Sprite,
    SpriteFrame,
    UITransform,
    assetManager,
    js,
} from 'cc';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow } from './GameFlow';
import { SaveManager } from './SaveManager';
import { Art } from '../ui/ArtPaths';
import { addHit, addSprite, addTextButton, loadFrame, onTap } from '../ui/UiKit';

const { ccclass } = _decorator;

const PAPER = new Color(236, 230, 214, 255);
/** 新导入的进入按钮，路径未进库时用 uuid 兜底 */
const BTN_ENTER_SF = '709f6587-fd22-4a73-b90c-53bc2d9d0b71@f9941';

@ccclass('Boot')
export class Boot extends Component {
    private _inited = false;

    async start() {
        if (this._inited) return;
        this._inited = true;
        if (typeof document !== 'undefined') {
            const splash = document.getElementById('splash');
            if (splash) splash.style.visibility = 'hidden';
        }

        for (const name of ['Title', 'Sub', 'EnterGame']) {
            const n = this.node.getChildByName(name);
            if (n) n.active = false;
        }

        const bootFrame = await loadFrame(Art.bootBg);
        let bg = this.node.getChildByName('Bg');
        if (!bg) {
            bg = await addSprite(this.node, 'Bg', Art.bootBg, 750, 1334, 0, 0);
        } else if (bootFrame) {
            const sp = bg.getComponent(Sprite);
            const ui = bg.getComponent(UITransform);
            if (ui) ui.setContentSize(750, 1334);
            if (sp) {
                sp.sizeMode = Sprite.SizeMode.CUSTOM;
                sp.spriteFrame = bootFrame;
            }
        }

        try {
            await ConfigDB.load();
            SaveManager.load();
            SaveManager.data.lastScene = 'Boot';
            SaveManager.write();
        } catch (err) {
            console.error('[Boot] 读表失败', err);
            this._toast('读表失败，请检查 config');
            return;
        }

        let enterFrame = await loadFrame(Art.btnEnter);
        if (!enterFrame) enterFrame = await this._loadSfByUuid(BTN_ENTER_SF);
        if (enterFrame) {
            const btn = new Node('EnterGame');
            btn.addComponent(UITransform).setContentSize(420, 120);
            const sp = btn.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.spriteFrame = enterFrame;
            btn.setPosition(0, -420, 0);
            this.node.addChild(btn);
            onTap(btn, () => GameFlow.openHome());
            addHit(this.node, 'HitEnter', 460, 140, 0, -420, () => GameFlow.openHome());
            const hit = this.node.getChildByName('HitEnter');
            if (hit) hit.setSiblingIndex(this.node.children.length - 1);
        } else {
            addTextButton(this.node, 'EnterGame', '进入游戏', 360, 88, 0, -420, () => GameFlow.openHome());
        }
    }

    private _loadSfByUuid(uuid: string): Promise<SpriteFrame | null> {
        return new Promise((resolve) => {
            assetManager.loadAny({ uuid }, (err, asset) => {
                if (err || !asset) {
                    resolve(null);
                    return;
                }
                if (asset instanceof SpriteFrame) {
                    resolve(asset);
                    return;
                }
                if (asset instanceof ImageAsset) {
                    resolve(SpriteFrame.createWithImage(asset));
                    return;
                }
                resolve(null);
            });
        });
    }

    private _toast(text: string): void {
        const node = new Node('Err');
        node.addComponent(UITransform).setContentSize(640, 80);
        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = 24;
        label.color = new Color(255, 120, 100, 255);
        label.overflow = Overflow.SHRINK;
        node.setPosition(0, -420, 0);
        this.node.addChild(node);
        void PAPER;
    }
}

const setClassId = (js as { _setClassId?: (id: string, ctor: unknown) => void })._setClassId;
if (setClassId) setClassId('8d4f0b23-5c9a-4e32-af17-b2e3d4c5f607', Boot);
