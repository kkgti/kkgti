/**
 * AchievementManager.ts - 成就系统
 * 成就完成后弹通知，部分直接奖励装饰品
 */

export interface AchievementDef {
    id: string;
    name: string;
    description: string;
    targetCount: number;
    coinReward: number;
    unlockItem?: string;    // 直接解锁的装饰品ID
}

/** 成就定义表 */
export const ACHIEVEMENTS: AchievementDef[] = [
    { id: 'tutorial_done', name: '初出茅庐', description: '完成教学', targetCount: 1, coinReward: 50 },
    { id: 'first_win', name: '首胜', description: '赢得第一场对战', targetCount: 1, coinReward: 100 },
    { id: 'combo_master', name: '连招大师', description: '单场达成8HIT连击', targetCount: 1, coinReward: 200, unlockItem: 'skin_flame' },
    { id: 'undefeated', name: '不败传说', description: '达成10连胜', targetCount: 1, coinReward: 0, unlockItem: 'frame_undefeated' },
    { id: 'super_expert', name: '必杀专家', description: '累计释放50次超必杀', targetCount: 50, coinReward: 300, unlockItem: 'effect_gold' },
    { id: 'iron_wall', name: '铜墙铁壁', description: '单场成功防御20次', targetCount: 1, coinReward: 200, unlockItem: 'skin_iron' },
    { id: 'throw_master', name: '投技达人', description: '累计投技成功100次', targetCount: 100, coinReward: 0, unlockItem: 'effect_vortex' },
    { id: 'grandmaster', name: '格斗宗师', description: '达到宗师段位', targetCount: 1, coinReward: 0, unlockItem: 'skin_grandmaster' },
    { id: 'veteran', name: '百战老兵', description: '累计对战100场', targetCount: 100, coinReward: 500, unlockItem: 'frame_veteran' },
    { id: 'perfect', name: '完美主义', description: '单回合不受伤获胜', targetCount: 1, coinReward: 300, unlockItem: 'skin_flawless' },
];

export class AchievementManager {
    /** 各成就累计进度 */
    private _progress: Record<string, number> = {};
    /** 已领取奖励的成就ID */
    private _claimed: Set<string> = new Set();

    onAchievementComplete: ((def: AchievementDef) => void) | null = null;

    init(savedProgress: Record<string, number>, claimedIds: string[]): void {
        this._progress = { ...savedProgress };
        this._claimed = new Set(claimedIds);
    }

    getProgress(achievementId: string): number {
        return this._progress[achievementId] || 0;
    }

    isClaimed(achievementId: string): boolean {
        return this._claimed.has(achievementId);
    }

    isCompleted(achievementId: string): boolean {
        const def = ACHIEVEMENTS.find(a => a.id === achievementId);
        if (!def) return false;
        return (this._progress[achievementId] || 0) >= def.targetCount;
    }

    /** 增加成就进度 */
    addProgress(achievementId: string, amount: number = 1): boolean {
        const def = ACHIEVEMENTS.find(a => a.id === achievementId);
        if (!def) return false;

        const prev = this._progress[achievementId] || 0;
        if (prev >= def.targetCount) return false; // 已完成

        const newVal = Math.min(prev + amount, def.targetCount);
        this._progress[achievementId] = newVal;

        if (newVal >= def.targetCount && prev < def.targetCount) {
            if (this.onAchievementComplete) this.onAchievementComplete(def);
            return true;
        }
        return false;
    }

    /** 直接设置进度（用于"单场"型成就） */
    setProgress(achievementId: string, value: number): boolean {
        const def = ACHIEVEMENTS.find(a => a.id === achievementId);
        if (!def) return false;

        const prev = this._progress[achievementId] || 0;
        if (prev >= def.targetCount) return false;

        if (value > prev) {
            this._progress[achievementId] = Math.min(value, def.targetCount);
            if (this._progress[achievementId] >= def.targetCount && prev < def.targetCount) {
                if (this.onAchievementComplete) this.onAchievementComplete(def);
                return true;
            }
        }
        return false;
    }

    /** 领取成就奖励 */
    claim(achievementId: string): { coins: number, unlockItem?: string } | null {
        if (!this.isCompleted(achievementId) || this._claimed.has(achievementId)) return null;
        const def = ACHIEVEMENTS.find(a => a.id === achievementId)!;
        this._claimed.add(achievementId);
        return { coins: def.coinReward, unlockItem: def.unlockItem };
    }

    /** 导出存档数据 */
    toSaveData(): { progress: Record<string, number>, claimed: string[] } {
        return {
            progress: { ...this._progress },
            claimed: Array.from(this._claimed),
        };
    }

    /** 是否有未领取的完成成就（红点提示） */
    hasUnclaimedComplete(): boolean {
        return ACHIEVEMENTS.some(def =>
            (this._progress[def.id] || 0) >= def.targetCount && !this._claimed.has(def.id)
        );
    }
}
