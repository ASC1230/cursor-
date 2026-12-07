import { _decorator, Component, director, js } from 'cc';
import { ConfigDB } from '../data/ConfigDB';
import { SCENE_NAMES } from './GameFlow';
import { SaveManager } from './SaveManager';
import { buildMeta, buildResult, buildWorldMap, HomeController } from '../ui/Pages';
import { ExploreController } from '../world/ExploreController';
import { CastleBattleController } from '../battle/CastleBattleController';

const { ccclass } = _decorator;

@ccclass('SceneShell')
export class SceneShell extends Component {
    async start() {
        if (!ConfigDB.ready) {
            try {
                await ConfigDB.load();
                SaveManager.load();
            } catch (e) {
                console.error('[SceneShell] 读表失败', e);
                return;
            }
        }

        const current = director.getScene();
        const sceneName = (current && current.name) || 'Boot';
        if (sceneName === SCENE_NAMES.Home) {
            let home = this.node.getComponent(HomeController);
            if (!home) home = this.node.addComponent(HomeController);
            // 显式初始化，避免组件 start 未触发时只剩背景图（start 内有 _inited 守卫）
            await home.start();
        } else if (sceneName === SCENE_NAMES.WorldMap) {
            await buildWorldMap(this.node);
        } else if (sceneName === SCENE_NAMES.Explore) {
            let ex = this.node.getComponent(ExploreController);
            if (!ex) ex = this.node.addComponent(ExploreController);
            await ex.start();
        } else if (sceneName === SCENE_NAMES.CastleBattle) {
            let bat = this.node.getComponent(CastleBattleController);
            if (!bat) bat = this.node.addComponent(CastleBattleController);
            await bat.start();
        } else if (sceneName === SCENE_NAMES.Meta) {
            await buildMeta(this.node);
        } else if (sceneName === SCENE_NAMES.Result) {
            await buildResult(this.node);
        }
    }
}

const setClassId = (js as { _setClassId?: (id: string, ctor: unknown) => void })._setClassId;
if (setClassId) setClassId('9e5a1c34-6d0b-4f43-b028-c3f4e5d60718', SceneShell);
