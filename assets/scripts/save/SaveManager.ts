/**
 * SaveManager.ts - 存档管理
 * 抖音环境用 tt.setStorageSync，浏览器环境用 localStorage
 */

import { LocalSaveData, createDefaultSaveData } from '../data/SaveData';

const SAVE_KEY = 'fight_game_save';

/** 检测是否在抖音小游戏环境 */
function isDouyin(): boolean {
    return typeof (globalThis as any).tt !== 'undefined';
}

function storageGet(key: string): string | null {
    try {
        if (isDouyin()) {
            return (globalThis as any).tt.getStorageSync(key) || null;
        }
        return localStorage.getItem(key);
    } catch (_) {
        return null;
    }
}

function storageSet(key: string, value: string): void {
    try {
        if (isDouyin()) {
            (globalThis as any).tt.setStorageSync(key, value);
        } else {
            localStorage.setItem(key, value);
        }
    } catch (_) { /* ignore */ }
}

export class SaveManager {
    private _data: LocalSaveData;
    private _backgroundTimestamp: number = 0;

    constructor() {
        this._data = createDefaultSaveData();
    }

    get data(): LocalSaveData { return this._data; }

    /** 从本地存储加载 */
    loadLocal(): boolean {
        try {
            const raw = storageGet(SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                // 合并（兼容新字段）
                this._data = { ...createDefaultSaveData(), ...parsed };
                return true;
            }
        } catch (e) {
            console.warn('[SaveManager] Load failed:', e);
        }
        this._data = createDefaultSaveData();
        return false;
    }

    /** 保存到本地存储 */
    saveLocal(): void {
        try {
            storageSet(SAVE_KEY, JSON.stringify(this._data));
        } catch (e) {
            console.warn('[SaveManager] Save failed:', e);
        }
    }

    /** 记录切后台时间戳 */
    setBackgroundTimestamp(ts: number): void {
        this._backgroundTimestamp = ts;
    }

    getBackgroundTimestamp(): number {
        return this._backgroundTimestamp;
    }

    /** 更新每日状态（检查日期变更，重置每日数据） */
    checkDailyReset(): void {
        const today = new Date().toISOString().slice(0, 10);

        if (this._data.lastPlayDate !== today) {
            // 新的一天
            this._data.dailyAdWatchCount = 0;
            this._data.dailyFreeReviveUsed = false;
            this._data.totalPlayTimeToday = 0;

            // 连续登录检查
            if (this._data.lastLoginDate) {
                const lastDate = new Date(this._data.lastLoginDate);
                const todayDate = new Date(today);
                const diffDays = Math.round((todayDate.getTime() - lastDate.getTime()) / (86400000));

                if (diffDays === 1) {
                    this._data.dailyLoginStreak++;
                } else if (diffDays > 1) {
                    this._data.dailyLoginStreak = 1; // 断签
                }
            } else {
                this._data.dailyLoginStreak = 1;
            }

            this._data.lastLoginDate = today;
            this._data.lastPlayDate = today;
            this.saveLocal();
        }
    }

    /** 记录对战结果 */
    recordFightResult(win: boolean, bestCombo: number, totalDamage: number): void {
        this._data.totalFights++;
        if (win) {
            this._data.totalWins++;
            this._data.currentWinStreak++;
            if (this._data.currentWinStreak > this._data.bestWinStreak) {
                this._data.bestWinStreak = this._data.currentWinStreak;
            }
        } else {
            this._data.currentWinStreak = 0;
        }

        if (bestCombo > this._data.bestCombo) {
            this._data.bestCombo = bestCombo;
        }
        if (totalDamage > this._data.bestDamage) {
            this._data.bestDamage = totalDamage;
        }

        this.saveLocal();
    }
}
