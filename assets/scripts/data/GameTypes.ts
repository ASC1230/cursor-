export type HeroRole = 'warrior' | 'tank' | 'mage' | 'support' | 'archer' | 'assassin';
export type CoreType = 'steel' | 'light' | 'wind';
export type EnemyKind = 'minion' | 'elite' | 'boss';
export type CardType = 'hero' | 'global' | 'castle';
export type PoiType = 'spawn' | 'hub' | 'clue' | 'rescue' | 'material' | 'treasure' | 'castle' | 'nest' | 'spirit' | 'gate';
export type EncounterType = 'castle' | 'boss';
export type RiskLevel = 'low' | 'mid' | 'high';

export interface StarStats {
    hp: number;
    atk: number;
    atkSpeed: number;
}

export interface HeroDef {
    id: string;
    name: string;
    shortName: string;
    role: HeroRole;
    core: CoreType;
    keywords: string[];
    rescueStageId: string;
    skillId: string;
    skillName: string;
    skillDesc: string;
    storyBefore: string;
    storyAfter: string;
    portrait: string;
    stars: Record<string, StarStats>;
}

export interface HeroesTable {
    version: string;
    rosterCap: number;
    maxFieldUnits: number;
    starMax: number;
    units: HeroDef[];
}

export interface MergeTable {
    version: string;
    requireSameId: boolean;
    requireSameStar: boolean;
    starSequence: number[];
    maxStar: number;
    maxFieldUnits: number;
    keepSameIdWeight: number;
    randomKindWeight: number;
    superEvolveChance: number;
    superStarBonus: number;
    resultLandsOnDropCell: boolean;
    randomPool: string[];
    rules: { fromStar: number; toStar: number }[];
    forbidden: string[];
}

export interface EnemyDef {
    id: string;
    name: string;
    kind: EnemyKind;
    role: string;
    biome: string;
    hp: number;
    atk: number;
    speed: number;
    castleDamage: number;
    dropGold: number | number[];
    behavior: string;
    bossPhases: number;
    enrageHpRatio?: number;
    clueId?: string;
}

export interface EnemiesTable {
    version: string;
    units: EnemyDef[];
}

export interface WaveGroup {
    enemyId: string;
    count: number;
    spawnDelay: number;
}

export interface WaveDef {
    index: number;
    interval: number;
    goldReward: number;
    isBoss: boolean;
    groups: WaveGroup[];
}

export interface EncounterDef {
    id: string;
    stageId: string;
    type: EncounterType;
    waves: WaveDef[];
}

export interface WavesTable {
    version: string;
    encounters: EncounterDef[];
}

export interface CardDef {
    id: string;
    name: string;
    type: CardType;
    rarity: string;
    targetHeroId: string | null;
    effect: { kind: string; value?: number; interval?: number };
    desc: string;
}

export interface CardsTable {
    version: string;
    draftSize: number;
    freeRefreshPerWave: number;
    cards: CardDef[];
}

export interface MapRoute {
    id: string;
    focus: string;
    risk: RiskLevel;
    nodes: string[];
}

export interface MapPoi {
    id: string;
    type: PoiType;
    name: string;
    tile: [number, number];
    required: boolean;
    payload?: Record<string, string | number>;
}

export interface FogRegion {
    id: string;
    rect: [number, number, number, number];
}

export interface MapDef {
    id: string;
    stageId: string;
    name: string;
    width: number;
    height: number;
    palette: string[];
    routes: MapRoute[];
    pois: MapPoi[];
    fogRegions: FogRegion[];
}

export interface MapsTable {
    version: string;
    tileSize: number;
    origin: string;
    maps: MapDef[];
}

export interface StageQuest {
    id: string;
    type: string;
    required: boolean;
    count?: number;
    item?: string;
    desc: string;
}

export interface ClueDef {
    id: string;
    index: number;
    numeral: string;
    from: string;
    text: string;
}

export interface StageDef {
    id: string;
    index: number;
    act: number;
    name: string;
    mapId: string;
    unlock: { type: string; stageId?: string; count?: number };
    style: string;
    bossId: string;
    clueId: string;
    castleEncounterId: string;
    bossEncounterId: string;
    castleCount: number;
    castleHp: number;
    rescueHeroIds: string[];
    quests: StageQuest[];
    rewards: { wood: number; ore: number; herb: number; gold: number; gems?: number; exp?: number; clueId: string };
}

export interface StagesTable {
    version: string;
    designResolution: { width: number; height: number };
    battleEconomy: {
        startGold: number;
        summonCost: number;
        refreshCost: number;
        killMinion: number[];
        killElite: number;
        waveReward: number[];
    };
    castle: {
        baseHp: number;
        hpPerChapter: number;
        materialBonusPerLevel: number;
        dmgMinion: number;
        dmgElite: number;
        dmgBossSkill: number;
    };
    rewardsDefault: Record<string, number[]>;
    clues: ClueDef[];
    stages: StageDef[];
}

export interface GameDatabase {
    heroes: HeroesTable;
    merge: MergeTable;
    enemies: EnemiesTable;
    waves: WavesTable;
    cards: CardsTable;
    maps: MapsTable;
    stages: StagesTable;
}

export const TABLE_FILES = [
    'heroes',
    'merge',
    'enemies',
    'waves',
    'cards',
    'maps',
    'stages',
] as const;
