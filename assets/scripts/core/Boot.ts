import {
    _decorator,
    Color,
    Component,
    Label,
    Node,
    Overflow,
    UITransform,
    js,
} from 'cc';
import { ConfigDB } from '../data/ConfigDB';
import { GameFlow } from './GameFlow';
import { SaveManager } from './SaveManager';
import { Art } from '../ui/ArtPaths';
import { addSprite, addTextButton } from '../ui/UiKit';

const { ccclass } = _decorator;

const PAPER = new Color(236, 230, 214, 255);

@ccclass('Boot')
export class Boot extends Component {
    async start() {
        if (typeof document !== 'undefined') {
            const splash = document.getElementById('splash');
            if (splash) splash.style.visibility = 'hidden';
        }

        const title = this.node.getChildByName('Title');
        if (title) title.active = false;
        const sub = this.node.getChildByName('Sub');
        if (sub) sub.active = false;

        if (!this.node.getChildByName('Bg')) {
            await addSprite(this.node, 'Bg', Art.bootBg, 750, 1334, 0, 0);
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

        addTextButton(this.node, 'EnterGame', '进入游戏', 360, 88, 0, -300, () => GameFlow.openHome());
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
