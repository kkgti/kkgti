/**
 * CollectionManager.ts - 收藏品管理
 * 皮肤/击杀特效/头像框的解锁/装备/购买
 */

export enum CollectionType {
    SKIN = 'skin',
    EFFECT = 'effect',
    FRAME = 'frame',
}

export interface CollectionItem {
    id: string;
    type: CollectionType;
    name: string;
    price: number;       // 0 = 成就/活动免费解锁
    description: string;
}

/** 商品目录 */
export const COLLECTION_CATALOG: CollectionItem[] = [
    // 换色皮肤（成就解锁，price=0）
    { id: 'skin_flame', type: CollectionType.SKIN, name: '烈焰', price: 0, description: '连招大师成就解锁' },
    { id: 'skin_iron', type: CollectionType.SKIN, name: '铁壁', price: 0, description: '铜墙铁壁成就解锁' },
    { id: 'skin_flawless', type: CollectionType.SKIN, name: '无瑕', price: 0, description: '完美主义成就解锁' },
    // 独立造型皮肤
    { id: 'skin_grandmaster', type: CollectionType.SKIN, name: '宗师', price: 0, description: '格斗宗师成就解锁' },
    { id: 'skin_shadow', type: CollectionType.SKIN, name: '暗影', price: 2000, description: '神秘的暗影战士' },
    { id: 'skin_random_recolor', type: CollectionType.SKIN, name: '随机换色', price: 0, description: '连续登录14天奖励' },
    { id: 'skin_random_unique', type: CollectionType.SKIN, name: '随机造型', price: 0, description: '连续登录28天奖励' },
    // 击杀特效
    { id: 'effect_gold', type: CollectionType.EFFECT, name: '金光', price: 0, description: '必杀专家成就解锁' },
    { id: 'effect_vortex', type: CollectionType.EFFECT, name: '漩涡', price: 0, description: '投技达人成就解锁' },
    { id: 'effect_lightning', type: CollectionType.EFFECT, name: '雷霆', price: 1500, description: '闪电击杀特效' },
    // 头像框
    { id: 'frame_undefeated', type: CollectionType.FRAME, name: '不败', price: 0, description: '不败传说成就解锁' },
    { id: 'frame_veteran', type: CollectionType.FRAME, name: '老兵', price: 0, description: '百战老兵成就解锁' },
    { id: 'frame_silver', type: CollectionType.FRAME, name: '白银', price: 0, description: '白银段位首达' },
    { id: 'frame_gold', type: CollectionType.FRAME, name: '黄金', price: 0, description: '黄金段位首达' },
    { id: 'frame_star', type: CollectionType.FRAME, name: '星辰', price: 500, description: '闪耀星辰头像框' },
];

export class CollectionManager {
    private _unlocked: Set<string> = new Set();
    private _equippedSkin: string = '';
    private _equippedEffect: string = '';
    private _equippedFrame: string = '';

    /** 皮肤碎片 */
    private _skinFragments: number = 0;
    /** 抽奖保底计数 */
    private _lotteryCount: number = 0;
    private static readonly PITY_THRESHOLD = 30;
    private static readonly FRAGMENTS_PER_SKIN = 10;

    get equippedSkin(): string { return this._equippedSkin; }
    get equippedEffect(): string { return this._equippedEffect; }
    get equippedFrame(): string { return this._equippedFrame; }
    get skinFragments(): number { return this._skinFragments; }

    onItemUnlocked: ((item: CollectionItem) => void) | null = null;

    init(unlocked: string[], skin: string, effect: string, frame: string, fragments: number, lotteryCount: number): void {
        this._unlocked = new Set(unlocked);
        this._equippedSkin = skin;
        this._equippedEffect = effect;
        this._equippedFrame = frame;
        this._skinFragments = fragments;
        this._lotteryCount = lotteryCount;
    }

    isUnlocked(itemId: string): boolean {
        return this._unlocked.has(itemId);
    }

    unlock(itemId: string): boolean {
        if (this._unlocked.has(itemId)) return false;
        this._unlocked.add(itemId);
        const item = COLLECTION_CATALOG.find(c => c.id === itemId);
        if (item && this.onItemUnlocked) this.onItemUnlocked(item);
        return true;
    }

    equip(itemId: string): boolean {
        if (!this._unlocked.has(itemId)) return false;
        const item = COLLECTION_CATALOG.find(c => c.id === itemId);
        if (!item) return false;

        switch (item.type) {
            case CollectionType.SKIN: this._equippedSkin = itemId; break;
            case CollectionType.EFFECT: this._equippedEffect = itemId; break;
            case CollectionType.FRAME: this._equippedFrame = itemId; break;
        }
        return true;
    }

    getUnlockedByType(type: CollectionType): CollectionItem[] {
        return COLLECTION_CATALOG.filter(c => c.type === type && this._unlocked.has(c.id));
    }

    /** 皮肤抽奖（看广告后调用） */
    lottery(): { type: 'coins' | 'fragment' | 'skin', amount: number, skinId?: string } {
        this._lotteryCount++;

        // 保底：30次必出完整皮肤
        if (this._lotteryCount >= CollectionManager.PITY_THRESHOLD) {
            const skinId = this._getRandomLockedSkin();
            if (skinId) {
                this._lotteryCount = 0;
                this.unlock(skinId);
                return { type: 'skin', amount: 1, skinId };
            }
            // 所有付费皮肤已拥有，不重置计数，走普通奖池
        }

        const roll = Math.random();
        if (roll < 0.10) {
            // 10% 完整皮肤
            const skinId = this._getRandomLockedSkin();
            if (skinId) {
                this._lotteryCount = 0;
                this.unlock(skinId);
                return { type: 'skin', amount: 1, skinId };
            }
            // 无可解锁皮肤，降级到碎片/金币
        }
        if (roll < 0.40) {
            // 30% 碎片
            this._skinFragments++;
            return { type: 'fragment', amount: 1 };
        }
        // 60% 金币
        const coinAmount = 30 + Math.floor(Math.random() * 50);
        return { type: 'coins', amount: coinAmount };
    }

    /** 碎片合成皮肤 */
    synthesizeSkin(): string | null {
        if (this._skinFragments < CollectionManager.FRAGMENTS_PER_SKIN) return null;
        const skinId = this._getRandomLockedSkin();
        if (!skinId) return null;
        this._skinFragments -= CollectionManager.FRAGMENTS_PER_SKIN;
        this.unlock(skinId);
        return skinId;
    }

    addFragments(count: number): void {
        this._skinFragments += count;
    }

    private _getRandomLockedSkin(): string | null {
        const locked = COLLECTION_CATALOG.filter(
            c => c.type === CollectionType.SKIN && !this._unlocked.has(c.id) && c.price > 0
        );
        if (locked.length === 0) return null;
        return locked[Math.floor(Math.random() * locked.length)].id;
    }

    toSaveData() {
        return {
            unlocked: Array.from(this._unlocked),
            equippedSkin: this._equippedSkin,
            equippedEffect: this._equippedEffect,
            equippedFrame: this._equippedFrame,
            skinFragments: this._skinFragments,
            lotteryCount: this._lotteryCount,
        };
    }
}
