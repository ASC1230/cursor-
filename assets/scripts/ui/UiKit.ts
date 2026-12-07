import {
    Color,
    Graphics,
    ImageAsset,
    Label,
    Node,
    Overflow,
    resources,
    Sprite,
    SpriteFrame,
    UITransform,
} from 'cc';

export const GOLD = new Color(232, 196, 122, 255);
export const PAPER = new Color(236, 230, 214, 255);
export const MINT = new Color(168, 214, 196, 255);
export const ORANGE = new Color(224, 138, 72, 255);
export const INK = new Color(30, 36, 48, 255);
export const DIM = new Color(180, 196, 188, 255);

const frameCache: Record<string, SpriteFrame | null> = {};

export function loadFrame(path: string): Promise<SpriteFrame | null> {
    if (path in frameCache) {
        return Promise.resolve(frameCache[path]);
    }
    return new Promise((resolve) => {
        resources.load(path, ImageAsset, (err, image) => {
            if (err || !image) {
                console.warn('[UiKit] missing', path);
                frameCache[path] = null;
                resolve(null);
                return;
            }
            const frame = SpriteFrame.createWithImage(image);
            frameCache[path] = frame;
            resolve(frame);
        });
    });
}

export function addLabel(
    parent: Node,
    name: string,
    text: string,
    size: number,
    color: Color,
    x: number,
    y: number,
    w = 680,
    h = 80,
    bold = false,
): Label {
    const node = new Node(name);
    node.addComponent(UITransform).setContentSize(w, h);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = size;
    label.lineHeight = size + 8;
    label.isBold = bold;
    label.color = color;
    label.enableWrapText = true;
    label.overflow = Overflow.SHRINK;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    node.setPosition(x, y, 0);
    parent.addChild(node);
    return label;
}

export async function addSprite(
    parent: Node,
    name: string,
    path: string,
    w: number,
    h: number,
    x: number,
    y: number,
    anchorX = 0.5,
    anchorY = 0.5,
): Promise<Node> {
    const node = new Node(name);
    const ui = node.addComponent(UITransform);
    ui.setContentSize(w, h);
    ui.setAnchorPoint(anchorX, anchorY);
    const sprite = node.addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    const frame = await loadFrame(path);
    if (frame) {
        sprite.spriteFrame = frame;
    } else {
        const g = node.addComponent(Graphics);
        g.fillColor = new Color(40, 70, 66, 180);
        g.rect(-w * anchorX, -h * anchorY, w, h);
        g.fill();
    }
    node.setPosition(x, y, 0);
    parent.addChild(node);
    return node;
}

export function onTap(node: Node, cb: () => void): void {
    node.on(Node.EventType.TOUCH_END, cb);
}

export function fillBg(parent: Node, color: Color): void {
    const node = new Node('Fill');
    node.addComponent(UITransform).setContentSize(750, 1334);
    const g = node.addComponent(Graphics);
    g.fillColor = color;
    g.rect(-375, -667, 750, 1334);
    g.fill();
    node.setPosition(0, 0, 0);
    parent.addChild(node);
}

export function addHit(parent: Node, name: string, w: number, h: number, x: number, y: number, cb: () => void): Node {
    const node = new Node(name);
    node.addComponent(UITransform).setContentSize(w, h);
    // Cocos 3.x：纯 UITransform 透明节点经常点不到，铺一层极淡 Graphics 才能命中
    const g = node.addComponent(Graphics);
    // alpha 过低会被引擎优化掉点不到；略抬高保证命中
    g.fillColor = new Color(0, 0, 0, 12);
    g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    node.setPosition(x, y, 0);
    parent.addChild(node);
    onTap(node, cb);
    return node;
}

export function addPanel(parent: Node, name: string, w: number, h: number, x: number, y: number, fill: Color, stroke?: Color): Node {
    const node = new Node(name);
    node.addComponent(UITransform).setContentSize(w, h);
    const g = node.addComponent(Graphics);
    g.fillColor = fill;
    g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    if (stroke) {
        g.strokeColor = stroke;
        g.lineWidth = 3;
        g.rect(-w / 2, -h / 2, w, h);
        g.stroke();
    }
    node.setPosition(x, y, 0);
    parent.addChild(node);
    return node;
}

export function addTextButton(
    parent: Node,
    name: string,
    text: string,
    w: number,
    h: number,
    x: number,
    y: number,
    cb: () => void,
    fill = new Color(196, 92, 48, 255),
): Node {
    const node = addPanel(parent, name, w, h, x, y, fill, GOLD);
    addLabel(node, 't', text, 30, new Color(255, 244, 214, 255), 0, 0, w - 20, h - 8, true);
    onTap(node, cb);
    return node;
}
