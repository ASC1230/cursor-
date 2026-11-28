import { sys } from 'cc';

export const SAVE_KEY = 'fyjz_save_v2';

export interface MapProgress {
    fogRevealed: string[];
    poisDone: string[];
    playerTile: [number, number] | null;
}

export interface SaveData {
    version: 2;
    createdAt: number;
    updatedAt: number;
    lastScene: string;
    lastStageId: string;
    playerName: string;
    level: number;
    exp: number;
    roster: string[];
    reserve: string[];
    inventory: {
        wood: number;
        ore: number;
        herb: number;
        gold: number;
        gems: number;
        treasures: number;
        shards: Record<string, number>;
    };
    clues: string[];
    maps: Record<string, MapProgress>;
    meta: {
        outfits: string[];
        equipmentLevel: number;
        pets: string[];
        mapLight: Record<string, number>;
        selectedSpirit: string;
        eggProgress: number;
    };
    flags: Record<string, boolean>;
}

function emptySave(): SaveData {
    return {
        version: 2,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        lastScene: 'Boot',
        lastStageId: 'stage_01_fog_valley',
        playerName: '拾音者',
        level: 1,
        exp: 0,
        roster: [],
        reserve: [],
        // 第一章开局给一点底子，商店/锻造/守关都能马上用
        inventory: { wood: 12, ore: 8, herb: 4, gold: 120, gems: 3, treasures: 0, shards: {} },
        clues: [],
        maps: {},
        meta: { outfits: [], equipmentLevel: 0, pets: [], mapLight: {}, selectedSpirit: '', eggProgress: 12 },
        flags: {},
    };
}

export class SaveManager {
    private static _data: SaveData = emptySave();

    static get data(): SaveData {
        return this._data;
    }

    static load(): SaveData {
        const raw = sys.localStorage.getItem(SAVE_KEY) || sys.localStorage.getItem('fyjz_save_v1');
        if (!raw) {
            this._data = emptySave();
            return this._data;
        }
        try {
            const parsed = JSON.parse(raw);
            this._data = { ...emptySave(), ...parsed, inventory: { ...emptySave().inventory, ...(parsed.inventory || {}) }, meta: { ...emptySave().meta, ...(parsed.meta || {}) } };
            this._data.version = 2;
        } catch (e) {
            console.warn('[SaveManager] 存档损坏，已重建', e);
            this._data = emptySave();
        }
        return this._data;
    }

    static write(): void {
        this._data.updatedAt = Date.now();
        sys.localStorage.setItem(SAVE_KEY, JSON.stringify(this._data));
    }

    static reset(): SaveData {
        this._data = emptySave();
        this.write();
        return this._data;
    }

    static rescueHero(heroId: string, rosterCap: number): void {
        if (this._data.roster.includes(heroId) || this._data.reserve.includes(heroId)) {
            this._data.inventory.shards[heroId] = (this._data.inventory.shards[heroId] || 0) + 1;
        } else if (this._data.roster.length < rosterCap) {
            this._data.roster.push(heroId);
        } else {
            this._data.reserve.push(heroId);
        }
        this.write();
    }

    static addClue(clueId: string): void {
        if (!this._data.clues.includes(clueId)) {
            this._data.clues.push(clueId);
            this.write();
        }
    }

    static markPoi(stageId: string, poiId: string): void {
        const map = this._data.maps[stageId] || { fogRevealed: [], poisDone: [], playerTile: null };
        if (!map.poisDone.includes(poiId)) map.poisDone.push(poiId);
        this._data.maps[stageId] = map;
        this.write();
    }

    static isPoiDone(stageId: string, poiId: string): boolean {
        return (this._data.maps[stageId] || { poisDone: [] }).poisDone.indexOf(poiId) >= 0;
    }

    static addExp(amount: number): void {
        this._data.exp += amount;
        while (this._data.exp >= this._data.level * 80) {
            this._data.exp -= this._data.level * 80;
            this._data.level += 1;
        }
        this.write();
    }

    static power(): number {
        return 1600 + this._data.level * 40 + this._data.roster.length * 90 + this._data.meta.equipmentLevel * 60 + this._data.inventory.treasures * 25;
    }

    static stageUnlocked(index: number, prevStageId?: string): boolean {
        if (index <= 1) return true;
        if (!prevStageId) return false;
        return this._data.flags[`clear_${prevStageId}`] === true;
    }
}
