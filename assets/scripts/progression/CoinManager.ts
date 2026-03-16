/**
 * CoinManager.ts - 金币管理
 * 纯免费经济系统，金币仅通过游玩/广告/任务获得
 */

import { EventBus, GameEvents } from '../core/EventBus';

/** 金币获取来源 */
export enum CoinSource {
    FIGHT_WIN = 'fight_win',
    FIGHT_LOSE = 'fight_lose',
    DAILY_TASK = 'daily_task',
    ACHIEVEMENT = 'achievement',
    LOGIN_REWARD = 'login_reward',
    AD_DOUBLE = 'ad_double',
    SHARE_REWARD = 'share_reward',
    RANK_REWARD = 'rank_reward',
}

/** 金币数值配置 */
export const COIN_REWARDS: Record<string, number> = {
    [CoinSource.FIGHT_WIN]: 40,
    [CoinSource.FIGHT_LOSE]: 15,
    [CoinSource.SHARE_REWARD]: 20,
};

export class CoinManager {
    private _balance: number = 0;
    onChange: ((balance: number, delta: number) => void) | null = null;

    get balance(): number { return this._balance; }

    init(savedBalance: number): void {
        this._balance = savedBalance;
    }

    /** 增加金币 */
    addCoins(amount: number, source: string): number {
        if (amount <= 0) return 0;
        this._balance += amount;
        if (this.onChange) this.onChange(this._balance, amount);
        EventBus.instance.emit(GameEvents.COIN_CHANGE, { balance: this._balance, delta: amount, source });
        return this._balance;
    }

    /** 消费金币，余额不足返回 false */
    spendCoins(amount: number, purpose: string): boolean {
        if (amount <= 0 || this._balance < amount) return false;
        this._balance -= amount;
        if (this.onChange) this.onChange(this._balance, -amount);
        EventBus.instance.emit(GameEvents.COIN_CHANGE, { balance: this._balance, delta: -amount, purpose });
        return true;
    }

    canAfford(amount: number): boolean {
        return this._balance >= amount;
    }

    /** 对战结算金币 */
    rewardFight(won: boolean, doubleFromAd: boolean): number {
        const base = won ? COIN_REWARDS[CoinSource.FIGHT_WIN] : COIN_REWARDS[CoinSource.FIGHT_LOSE];
        const amount = doubleFromAd ? base * 2 : base;
        this.addCoins(amount, won ? CoinSource.FIGHT_WIN : CoinSource.FIGHT_LOSE);
        return amount;
    }
}
