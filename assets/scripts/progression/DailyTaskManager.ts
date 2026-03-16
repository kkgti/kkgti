/**
 * DailyTaskManager.ts - 每日任务系统
 * 每日00:00重置，完成全部任务获得额外奖励
 */

export interface DailyTask {
    id: string;
    description: string;
    targetCount: number;
    currentCount: number;
    reward: number;        // 金币奖励
    completed: boolean;
    claimed: boolean;
    requiresAd: boolean;   // 是否需要看广告解锁
    unlocked: boolean;
}

/** 每日任务配置 */
const TASK_TEMPLATES: Omit<DailyTask, 'currentCount' | 'completed' | 'claimed' | 'unlocked'>[] = [
    { id: 'fight_1', description: '完成1场对战', targetCount: 1, reward: 30, requiresAd: false },
    { id: 'win_1', description: '赢得1场对战', targetCount: 1, reward: 50, requiresAd: false },
    { id: 'combo_3', description: '完成3段连招', targetCount: 3, reward: 20, requiresAd: false },
    { id: 'super_1', description: '使用1次超必杀', targetCount: 1, reward: 20, requiresAd: false },
    { id: 'perfect_block_3', description: '完美防御3次', targetCount: 3, reward: 80, requiresAd: true },
];

const ALL_CLEAR_BONUS = 100;

export class DailyTaskManager {
    private _tasks: DailyTask[] = [];
    private _allClearClaimed: boolean = false;

    onTaskUpdate: ((task: DailyTask) => void) | null = null;
    onAllClear: (() => void) | null = null;

    get tasks(): readonly DailyTask[] { return this._tasks; }
    get allClearClaimed(): boolean { return this._allClearClaimed; }

    /** 初始化/重置每日任务 */
    resetDaily(): void {
        this._tasks = TASK_TEMPLATES.map(t => ({
            ...t,
            currentCount: 0,
            completed: false,
            claimed: false,
            unlocked: !t.requiresAd,
        }));
        this._allClearClaimed = false;
    }

    /** 从存档恢复 */
    loadFromSave(saved: { tasks: DailyTask[], allClearClaimed: boolean }): void {
        this._tasks = saved.tasks;
        this._allClearClaimed = saved.allClearClaimed;
    }

    /** 导出存档数据 */
    toSaveData(): { tasks: DailyTask[], allClearClaimed: boolean } {
        return { tasks: [...this._tasks], allClearClaimed: this._allClearClaimed };
    }

    /** 通过看广告解锁高奖励任务 */
    unlockAdTask(taskId: string): boolean {
        const task = this._tasks.find(t => t.id === taskId);
        if (!task || !task.requiresAd || task.unlocked) return false;
        task.unlocked = true;
        if (this.onTaskUpdate) this.onTaskUpdate(task);
        return true;
    }

    /** 推进任务进度 */
    progress(taskId: string, amount: number = 1): void {
        const task = this._tasks.find(t => t.id === taskId);
        if (!task || !task.unlocked || task.completed) return;

        task.currentCount = Math.min(task.currentCount + amount, task.targetCount);
        if (task.currentCount >= task.targetCount) {
            task.completed = true;
        }
        if (this.onTaskUpdate) this.onTaskUpdate(task);
    }

    /** 领取任务奖励，返回金币数（0=不可领取） */
    claimReward(taskId: string): number {
        const task = this._tasks.find(t => t.id === taskId);
        if (!task || !task.completed || task.claimed) return 0;
        task.claimed = true;
        if (this.onTaskUpdate) this.onTaskUpdate(task);

        // 检查是否全部完成
        if (this._isAllClear() && !this._allClearClaimed) {
            if (this.onAllClear) this.onAllClear();
        }

        return task.reward;
    }

    /** 领取全清奖励 */
    claimAllClearBonus(): number {
        if (!this._isAllClear() || this._allClearClaimed) return 0;
        this._allClearClaimed = true;
        return ALL_CLEAR_BONUS;
    }

    /** 是否有未领取的奖励（红点提示用） */
    hasUnclaimedReward(): boolean {
        return this._tasks.some(t => t.completed && !t.claimed) ||
               (this._isAllClear() && !this._allClearClaimed);
    }

    private _isAllClear(): boolean {
        // 所有任务（含广告任务）必须已解锁且已领取
        return this._tasks.every(t => t.unlocked && t.claimed);
    }
}
