/**
 * LoginRewardManager.ts - 连续登录奖励
 * 7天小循环 + 14天/28天大奖，断签从Day1重新开始（大奖进度保留）
 */

export interface LoginReward {
    day: number;
    coins: number;
    skinFragments?: number;
    specialItem?: string;   // 特殊奖励物品ID
}

/** 登录奖励配置 */
const LOGIN_REWARDS: LoginReward[] = [
    { day: 1, coins: 50 },
    { day: 2, coins: 80 },
    { day: 3, coins: 120, skinFragments: 1 },
    { day: 4, coins: 150 },
    { day: 5, coins: 200, skinFragments: 1 },
    { day: 6, coins: 300 },
    { day: 7, coins: 500, skinFragments: 3 },
];

/** 大奖（进度不因断签重置） */
const MILESTONE_REWARDS: LoginReward[] = [
    { day: 14, coins: 1000, specialItem: 'skin_random_recolor' },
    { day: 28, coins: 2000, specialItem: 'skin_random_unique' },
];

export class LoginRewardManager {
    private _streak: number = 0;
    private _totalLoginDays: number = 0;      // 累计登录天数（大奖用）
    private _todayClaimed: boolean = false;
    private _milestonesClaimed: Set<number> = new Set();

    onRewardAvailable: ((reward: LoginReward) => void) | null = null;
    onMilestoneAvailable: ((reward: LoginReward) => void) | null = null;

    get streak(): number { return this._streak; }
    get totalLoginDays(): number { return this._totalLoginDays; }
    get todayClaimed(): boolean { return this._todayClaimed; }

    init(streak: number, totalDays: number, milestonesClaimed: number[]): void {
        this._streak = streak;
        this._totalLoginDays = totalDays;
        this._milestonesClaimed = new Set(milestonesClaimed);
        this._todayClaimed = false;
    }

    /** 新的一天到来时调用 */
    onNewDay(isConsecutive: boolean): void {
        this._todayClaimed = false;

        if (isConsecutive) {
            this._streak++;
        } else {
            this._streak = 1; // 断签重置
        }
        this._totalLoginDays++;

        // 通知有可领取的登录奖励
        const reward = this._getTodayReward();
        if (reward && this.onRewardAvailable) {
            this.onRewardAvailable(reward);
        }

        // 检查大奖
        const milestone = MILESTONE_REWARDS.find(
            m => this._totalLoginDays >= m.day && !this._milestonesClaimed.has(m.day)
        );
        if (milestone && this.onMilestoneAvailable) {
            this.onMilestoneAvailable(milestone);
        }
    }

    /** 领取今日登录奖励 */
    claimDailyReward(): LoginReward | null {
        if (this._todayClaimed) return null;
        const reward = this._getTodayReward();
        if (!reward) return null;
        this._todayClaimed = true;
        return reward;
    }

    /** 领取大奖 */
    claimMilestone(day: number): LoginReward | null {
        if (this._milestonesClaimed.has(day)) return null;
        const milestone = MILESTONE_REWARDS.find(m => m.day === day);
        if (!milestone || this._totalLoginDays < day) return null;
        this._milestonesClaimed.add(day);
        return milestone;
    }

    /** 获取今日奖励配置（7天循环） */
    private _getTodayReward(): LoginReward | null {
        const dayInCycle = ((this._streak - 1) % 7) + 1; // 1-7
        return LOGIN_REWARDS.find(r => r.day === dayInCycle) || null;
    }

    toSaveData(): { streak: number, totalDays: number, milestonesClaimed: number[] } {
        return {
            streak: this._streak,
            totalDays: this._totalLoginDays,
            milestonesClaimed: Array.from(this._milestonesClaimed),
        };
    }
}
