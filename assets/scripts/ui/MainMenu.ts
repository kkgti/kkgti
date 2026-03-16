/**
 * MainMenu.ts - 主菜单数据层
 * 快速对战 / 排位挑战 / 练习模式 + 底部功能入口
 */

export enum MenuAction {
    QUICK_FIGHT = 'quick_fight',
    RANKED = 'ranked',
    PRACTICE = 'practice',
    DAILY_TASKS = 'daily_tasks',
    LEADERBOARD = 'leaderboard',
    COLLECTION = 'collection',
    ACHIEVEMENTS = 'achievements',
    SETTINGS = 'settings',
}

export interface MainMenuData {
    coins: number;
    hasTaskRedDot: boolean;         // 每日任务有未领取
    hasAchievementRedDot: boolean;  // 成就有未领取
    hasLoginReward: boolean;        // 有登录奖励未领取
    rankInfo?: string;              // 段位信息 e.g. "黄金III ★★"
}

export class MainMenu {
    private _data: MainMenuData = {
        coins: 0,
        hasTaskRedDot: false,
        hasAchievementRedDot: false,
        hasLoginReward: false,
    };

    onAction: ((action: MenuAction) => void) | null = null;

    getData(): MainMenuData {
        return { ...this._data };
    }

    updateData(partial: Partial<MainMenuData>): void {
        Object.assign(this._data, partial);
    }

    handleAction(action: MenuAction): void {
        if (this.onAction) this.onAction(action);
    }
}
