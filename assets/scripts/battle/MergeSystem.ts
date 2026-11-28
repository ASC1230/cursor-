import { ConfigDB } from '../data/ConfigDB';

export interface FieldUnit {
    uid: number;
    heroId: string;
    star: number;
    cell: number;
}

/** 同级同种 → 升一星；种类按表内权重随机。 */
export function tryMerge(a: FieldUnit, b: FieldUnit): FieldUnit | null {
    const table = ConfigDB.db.merge;
    if (a.heroId !== b.heroId || a.star !== b.star) return null;
    if (a.star >= table.maxStar) return null;
    const rule = table.rules.find((r) => r.fromStar === a.star);
    if (!rule) return null;
    let heroId = a.heroId;
    if (Math.random() < table.randomKindWeight) {
        const pool = table.randomPool.filter((id) => id !== a.heroId);
        if (pool.length) heroId = pool[Math.floor(Math.random() * pool.length)];
    }
    let star = rule.toStar;
    if (Math.random() < table.superEvolveChance) {
        star = Math.min(table.maxStar, star + table.superStarBonus);
    }
    return { uid: a.uid, heroId, star, cell: b.cell };
}
