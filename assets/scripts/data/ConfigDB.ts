import { JsonAsset, resources } from 'cc';
import {
    CardDef,
    EnemyDef,
    EncounterDef,
    GameDatabase,
    HeroDef,
    MapDef,
    StageDef,
    TABLE_FILES,
} from './GameTypes';

function loadJson<T>(path: string): Promise<T> {
    return new Promise((resolve, reject) => {
        resources.load(`config/${path}`, JsonAsset, (err, asset) => {
            if (err || !asset) {
                reject(err || new Error(`missing config/${path}`));
                return;
            }
            resolve(asset.json as T);
        });
    });
}

export class ConfigDB {
    private static _db: GameDatabase | null = null;

    static get db(): GameDatabase {
        if (!this._db) {
            throw new Error('ConfigDB 尚未载入');
        }
        return this._db;
    }

    static get ready(): boolean {
        return this._db !== null;
    }

    static async load(): Promise<GameDatabase> {
        if (this._db) {
            return this._db;
        }
        const [
            heroes,
            merge,
            enemies,
            waves,
            cards,
            maps,
            stages,
        ] = await Promise.all(TABLE_FILES.map((name) => loadJson<any>(name)));
        this._db = { heroes, merge, enemies, waves, cards, maps, stages };
        const issues = this.validate(this._db);
        if (issues.length) {
            console.warn('[ConfigDB] 校验警告:\n' + issues.join('\n'));
        } else {
            console.log('[ConfigDB] 7 张表载入并通过交叉引用校验');
        }
        return this._db;
    }

    static hero(id: string): HeroDef | undefined {
        return this.db.heroes.units.find((h) => h.id === id);
    }

    static enemy(id: string): EnemyDef | undefined {
        return this.db.enemies.units.find((e) => e.id === id);
    }

    static card(id: string): CardDef | undefined {
        return this.db.cards.cards.find((c) => c.id === id);
    }

    static stage(id: string): StageDef | undefined {
        return this.db.stages.stages.find((s) => s.id === id);
    }

    static stageByIndex(index: number): StageDef | undefined {
        return this.db.stages.stages.find((s) => s.index === index);
    }

    static map(id: string): MapDef | undefined {
        return this.db.maps.maps.find((m) => m.id === id);
    }

    static mapByStage(stageId: string): MapDef | undefined {
        return this.db.maps.maps.find((m) => m.stageId === stageId);
    }

    static encounter(id: string): EncounterDef | undefined {
        return this.db.waves.encounters.find((e) => e.id === id);
    }

    static summary(): string {
        const db = this.db;
        return [
            `英雄 ${db.heroes.units.length}`,
            `敌人 ${db.enemies.units.length}`,
            `遭遇 ${db.waves.encounters.length}`,
            `卡牌 ${db.cards.cards.length}`,
            `地图 ${db.maps.maps.length}`,
            `章节 ${db.stages.stages.length}`,
            `线索 ${db.stages.clues.length}`,
        ].join('  ·  ');
    }

    static validate(db: GameDatabase): string[] {
        const issues: string[] = [];
        const heroIds = new Set(db.heroes.units.map((h) => h.id));
        const enemyIds = new Set(db.enemies.units.map((e) => e.id));
        const stageIds = new Set(db.stages.stages.map((s) => s.id));
        const mapIds = new Set(db.maps.maps.map((m) => m.id));
        const encounterIds = new Set(db.waves.encounters.map((e) => e.id));
        const clueIds = new Set(db.stages.clues.map((c) => c.id));

        db.merge.randomPool.forEach((id) => {
            if (!heroIds.has(id)) issues.push(`merge.randomPool 未知英雄 ${id}`);
        });
        db.cards.cards.forEach((c) => {
            if (c.targetHeroId && !heroIds.has(c.targetHeroId)) {
                issues.push(`cards ${c.id} 未知英雄 ${c.targetHeroId}`);
            }
        });
        db.waves.encounters.forEach((enc) => {
            if (!stageIds.has(enc.stageId)) issues.push(`waves ${enc.id} 未知章节 ${enc.stageId}`);
            enc.waves.forEach((w) => {
                w.groups.forEach((g) => {
                    if (!enemyIds.has(g.enemyId)) issues.push(`waves ${enc.id}#${w.index} 未知敌人 ${g.enemyId}`);
                });
            });
        });
        db.maps.maps.forEach((m) => {
            if (!stageIds.has(m.stageId)) issues.push(`maps ${m.id} 未知章节 ${m.stageId}`);
            const poiIds = new Set(m.pois.map((p) => p.id));
            m.routes.forEach((r) => {
                r.nodes.forEach((n) => {
                    if (!poiIds.has(n)) issues.push(`maps ${m.id} 路线 ${r.id} 未知点位 ${n}`);
                });
            });
            m.pois.forEach((p) => {
                const heroId = p.payload && p.payload.heroId;
                if (typeof heroId === 'string' && !heroIds.has(heroId)) {
                    issues.push(`maps ${m.id} 点位 ${p.id} 未知英雄 ${heroId}`);
                }
                const encounterId = p.payload && p.payload.encounterId;
                if (typeof encounterId === 'string' && !encounterIds.has(encounterId)) {
                    issues.push(`maps ${m.id} 点位 ${p.id} 未知遭遇 ${encounterId}`);
                }
            });
        });
        db.stages.stages.forEach((s) => {
            if (!mapIds.has(s.mapId)) issues.push(`stages ${s.id} 未知地图 ${s.mapId}`);
            if (!enemyIds.has(s.bossId)) issues.push(`stages ${s.id} 未知 Boss ${s.bossId}`);
            if (!clueIds.has(s.clueId)) issues.push(`stages ${s.id} 未知线索 ${s.clueId}`);
            if (!encounterIds.has(s.castleEncounterId)) issues.push(`stages ${s.id} 未知城堡遭遇`);
            if (!encounterIds.has(s.bossEncounterId)) issues.push(`stages ${s.id} 未知 Boss 遭遇`);
            s.rescueHeroIds.forEach((id) => {
                if (!heroIds.has(id)) issues.push(`stages ${s.id} 未知营救 ${id}`);
            });
        });
        if (db.heroes.units.length !== 6) issues.push('英雄应为 6 名伙伴');
        if (db.stages.stages.length < 6 || db.stages.stages.length > 8) issues.push('章节数量异常');
        if (db.cards.cards.length !== 12) issues.push('卡池先按 12 张落地');
        return issues;
    }
}
