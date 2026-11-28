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
            this.node.addComponent(HomeController);
        } else if (sceneName === SCENE_NAMES.WorldMap) {
            await buildWorldMap(this.node);
        } else if (sceneName === SCENE_NAMES.Explore) {
            this.node.addComponent(ExploreController);
        } else if (sceneName === SCENE_NAMES.CastleBattle) {
            this.node.addComponent(CastleBattleController);
        } else if (sceneName === SCENE_NAMES.Meta) {
            await buildMeta(this.node);
        } else if (sceneName === SCENE_NAMES.Result) {
            await buildResult(this.node);
        }
    }
}

const setClassId = (js as { _setClassId?: (id: string, ctor: unknown) => void })._setClassId;
if (setClassId) setClassId('9e5a1c34-6d0b-4f43-b028-c3f4e5d60718', SceneShell);
