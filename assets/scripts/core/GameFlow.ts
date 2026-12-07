import { Director, Node, director, js } from 'cc';
import { ConfigDB } from '../data/ConfigDB';
import { SaveManager } from './SaveManager';

export type FlowState =
    | 'Init'
    | 'Home'
    | 'WorldMap'
    | 'Explore'
    | 'Rescue'
    | 'CastleDraft'
    | 'Place'
    | 'Battle'
    | 'Merge'
    | 'Perk'
    | 'Victory'
    | 'Fail'
    | 'Result';

export type MetaPage = 'quest' | 'achieve' | 'evolve' | 'shop' | 'role' | 'codex' | 'spirit' | 'eggs' | 'forge' | 'collection' | 'mount' | 'weapon' | 'totem' | 'skin' | 'pet' | 'clue';

export const SCENE_NAMES = {
    Boot: 'Boot',
    Home: 'Home',
    WorldMap: 'WorldMap',
    Explore: 'Explore',
    CastleBattle: 'CastleBattle',
    Meta: 'Meta',
    Result: 'Result',
} as const;

const STATE_SCENE: Partial<Record<FlowState, string>> = {
    Home: SCENE_NAMES.Home,
    WorldMap: SCENE_NAMES.WorldMap,
    Explore: SCENE_NAMES.Explore,
    Rescue: SCENE_NAMES.Explore,
    CastleDraft: SCENE_NAMES.CastleBattle,
    Place: SCENE_NAMES.CastleBattle,
    Battle: SCENE_NAMES.CastleBattle,
    Merge: SCENE_NAMES.CastleBattle,
    Perk: SCENE_NAMES.CastleBattle,
    Victory: SCENE_NAMES.Result,
    Fail: SCENE_NAMES.Result,
    Result: SCENE_NAMES.Result,
};

export interface BattleLoot {
    gold: number;
    gems: number;
    exp: number;
    wood: number;
    ore: number;
    herb: number;
    treasures: number;
}

export class GameFlow {
    static state: FlowState = 'Init';
    static currentStageId = 'stage_01_fog_valley';
    static lastBattleWon = false;
    static rewardGranted = false;
    static lastLoot: BattleLoot | null = null;
    static metaPage: MetaPage = 'shop';
    /** 子页返回目标：角色图标页回到角色，其余回地图首页 */
    static metaReturn: 'home' | MetaPage = 'home';
    /** 探索重生点：center=地图正中；fail=守关失败回中央 */
    static exploreSpawn: 'default' | 'center' | 'north' = 'default';
    static exploreZone: 'center' | 'n' | 'e' | 's' | 'w' = 'center';
    static gateReadyPromptShown = false;
    static gateGuideActive = false;

    static goto(state: FlowState): void {
        this.state = state;
        const scene = STATE_SCENE[state];
        if (!scene) return;
        SaveManager.data.lastScene = scene;
        SaveManager.data.lastStageId = this.currentStageId;
        SaveManager.write();
        director.loadScene(scene);
    }

    static openHome(): void {
        this.goto('Home');
    }

    static enterStage(stageId: string): void {
        this.currentStageId = stageId;
        this.goto('Explore');
    }

    static startAdventure(): void {
        this.goto('Explore');
    }

    static startExplore(): void {
        this.goto('Explore');
    }

    static returnExploreCenter(): void {
        this.exploreSpawn = 'center';
        this.exploreZone = 'center';
        this.goto('Explore');
    }

    static startCastle(): void {
        this.goto('CastleDraft');
    }

    static openMeta(page: MetaPage, back: 'home' | MetaPage = 'home'): void {
        this.metaPage = page;
        this.metaReturn = back;
        SaveManager.data.lastScene = SCENE_NAMES.Meta;
        SaveManager.write();
        director.loadScene(SCENE_NAMES.Meta);
    }

    static grantBattleRewards(win: boolean): BattleLoot {
        const stage = ConfigDB.stage(this.currentStageId);
        const k = win ? 1 : 0.35;
        const loot: BattleLoot = {
            gold: Math.round((stage ? stage.rewards.gold : 80) * k),
            gems: Math.max(1, Math.round((stage?.rewards.gems ?? 2) * (win ? 1 : 0.4))),
            exp: Math.round((stage?.rewards.exp ?? 36) * k),
            wood: Math.round((stage ? stage.rewards.wood : 20) * k),
            ore: Math.round((stage ? stage.rewards.ore : 16) * k),
            herb: Math.round((stage ? stage.rewards.herb : 8) * k),
            treasures: win ? 1 : 0,
        };
        const inv = SaveManager.data.inventory;
        inv.gold += loot.gold;
        inv.gems += loot.gems;
        inv.wood += loot.wood;
        inv.ore += loot.ore;
        inv.herb += loot.herb;
        inv.treasures += loot.treasures;
        SaveManager.addExp(loot.exp);
        if (win && stage) {
            SaveManager.addClue(stage.clueId);
            SaveManager.data.flags[`clear_${stage.id}`] = true;
        }
        SaveManager.write();
        this.lastLoot = loot;
        this.rewardGranted = true;
        return loot;
    }

    static battleWin(): void {
        this.lastBattleWon = true;
        this.rewardGranted = false;
        this.grantBattleRewards(true);
        this.goto('Victory');
    }

    static battleFail(): void {
        this.lastBattleWon = false;
        this.rewardGranted = false;
        this.grantBattleRewards(false);
        this.exploreSpawn = 'center';
        this.exploreZone = 'center';
        this.goto('Fail');
    }
}

const SCENE_CLASS: Record<string, string> = {
    Main: 'Boot',
    Boot: 'Boot',
    Home: 'SceneShell',
    WorldMap: 'SceneShell',
    Explore: 'SceneShell',
    CastleBattle: 'SceneShell',
    Meta: 'SceneShell',
    Result: 'SceneShell',
};

type Startable = { start?: () => Promise<void> | void };

function ensureSceneScript(scene: Node): void {
    const className = SCENE_CLASS[scene.name];
    if (!className) return;
    const canvas = scene.getChildByName('Canvas');
    if (!canvas) return;
    const Cls = js.getClassByName(className) as unknown as (new () => Startable) | null;
    if (!Cls) return;
    const host = canvas as unknown as {
        getComponent(c: unknown): Startable | null;
        addComponent(c: unknown): Startable;
    };
    let comp = host.getComponent(Cls);
    if (!comp) {
        comp = host.addComponent(Cls);
    }
    // 运行时 addComponent 后 start 不保证触发，这里显式跑一次（组件内有 _inited 守卫）
    if (comp && typeof comp.start === 'function') {
        void comp.start();
    }
    if (typeof document !== 'undefined') {
        const splash = document.getElementById('splash');
        if (splash) splash.style.visibility = 'hidden';
    }
}

director.on(Director.EVENT_AFTER_SCENE_LAUNCH, ensureSceneScript);

function kickEnsure(): void {
    const scene = director.getScene();
    if (scene) ensureSceneScript(scene);
}

kickEnsure();
if (typeof setTimeout !== 'undefined') {
    setTimeout(kickEnsure, 0);
    setTimeout(kickEnsure, 200);
    setTimeout(kickEnsure, 800);
}
