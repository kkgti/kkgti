/**
 * CollectionUI.ts - 收藏品/商城界面数据层
 * 皮肤/击杀特效/头像框的浏览/购买/装备
 */

import { CollectionType, CollectionItem, COLLECTION_CATALOG } from '../progression/CollectionManager';

export enum CollectionTab {
    SKINS = 'skins',
    EFFECTS = 'effects',
    FRAMES = 'frames',
}

export interface CollectionUIItem {
    item: CollectionItem;
    unlocked: boolean;
    equipped: boolean;
}

export class CollectionUI {
    private _currentTab: CollectionTab = CollectionTab.SKINS;
    private _unlockedSet: Set<string> = new Set();
    private _equippedSkin: string = '';
    private _equippedEffect: string = '';
    private _equippedFrame: string = '';

    onPurchase: ((itemId: string) => void) | null = null;
    onEquip: ((itemId: string) => void) | null = null;
    onLottery: (() => void) | null = null;

    get currentTab(): CollectionTab { return this._currentTab; }

    setTab(tab: CollectionTab): void {
        this._currentTab = tab;
    }

    /** 更新状态（从 CollectionManager 同步） */
    refresh(unlocked: string[], skin: string, effect: string, frame: string): void {
        this._unlockedSet = new Set(unlocked);
        this._equippedSkin = skin;
        this._equippedEffect = effect;
        this._equippedFrame = frame;
    }

    /** 获取当前 tab 下的物品列表 */
    getItems(): CollectionUIItem[] {
        const typeMap: Record<CollectionTab, CollectionType> = {
            [CollectionTab.SKINS]: CollectionType.SKIN,
            [CollectionTab.EFFECTS]: CollectionType.EFFECT,
            [CollectionTab.FRAMES]: CollectionType.FRAME,
        };
        const type = typeMap[this._currentTab];

        const equippedMap: Record<CollectionType, string> = {
            [CollectionType.SKIN]: this._equippedSkin,
            [CollectionType.EFFECT]: this._equippedEffect,
            [CollectionType.FRAME]: this._equippedFrame,
        };

        return COLLECTION_CATALOG
            .filter(c => c.type === type)
            .map(item => ({
                item,
                unlocked: this._unlockedSet.has(item.id),
                equipped: equippedMap[type] === item.id,
            }));
    }
}
