/**
 * RankManager.ts - 排位段位系统
 * 青铜→白银→黄金→钻石→宗师
 * 胜利加星，失败扣星，攒够星数晋级，星数归零降级
 */

import { RANK_TIER_CONFIGS, RANK_REWARDS, RankTier, RankReward, getRankDisplayText } from '../data/RankConfig';
import { AIDifficulty } from '../data/AILevelConfig';

export interface RankData {
    tierIndex: number;      // 段位索引（0=青铜, 4=宗师）
    division: number;       // 小段（0=最高, divisions-1=最低）
    stars: number;          // 当前星数
    rewardsClaimed: string[]; // 已领取首达奖励的段位
}

export interface RankChangeResult {
    promoted: boolean;
    demoted: boolean;
    tierChanged: boolean;
    newRankDisplay: string;
    firstTimeReward: RankReward | null;
}

export class RankManager {
    private _data: RankData = {
        tierIndex: 0,
        division: 2,     // 从青铜III开始
        stars: 0,
        rewardsClaimed: [],
    };

    /** 已达到过的最高段位（用于首达奖励判定） */
    private _highestTierReached: number = 0;

    onRankChange: ((result: RankChangeResult) => void) | null = null;

    get tierIndex(): number { return this._data.tierIndex; }
    get division(): number { return this._data.division; }
    get stars(): number { return this._data.stars; }

    get currentTier(): RankTier {
        return RANK_TIER_CONFIGS[this._data.tierIndex].tier;
    }

    get displayText(): string {
        return getRankDisplayText(this._data.tierIndex, this._data.division, this._data.stars);
    }

    /** 当前段位对应的AI难度 */
    getAIDifficulty(): AIDifficulty {
        const config = RANK_TIER_CONFIGS[this._data.tierIndex];
        return config.aiDifficulty as AIDifficulty;
    }

    /** 初始化/从存档恢复 */
    init(data?: RankData): void {
        if (data) {
            this._data = { ...data };
            this._highestTierReached = data.tierIndex;
        }
    }

    /** 导出存档 */
    toSaveData(): RankData {
        return { ...this._data };
    }

    /** 排位赛胜利 */
    reportWin(): RankChangeResult {
        const config = RANK_TIER_CONFIGS[this._data.tierIndex];
        this._data.stars += config.winStars;

        let promoted = false;
        let tierChanged = false;

        // 检查晋级
        if (this._data.stars >= config.starsPerDivision) {
            this._data.stars = 0;
            promoted = true;

            if (this._data.division > 0) {
                // 小段晋级（III→II→I）
                this._data.division--;
            } else if (this._data.tierIndex < RANK_TIER_CONFIGS.length - 1) {
                // 大段晋级
                this._data.tierIndex++;
                const newConfig = RANK_TIER_CONFIGS[this._data.tierIndex];
                this._data.division = newConfig.divisions - 1; // 新段位最低小段
                tierChanged = true;
            } else {
                // 已是最高段位
                this._data.stars = config.starsPerDivision; // 保持满星
                promoted = false;
            }
        }

        // 首达奖励
        let firstTimeReward: RankReward | null = null;
        if (tierChanged && this._data.tierIndex > this._highestTierReached) {
            this._highestTierReached = this._data.tierIndex;
            const tier = RANK_TIER_CONFIGS[this._data.tierIndex].tier;
            const reward = RANK_REWARDS.find(r => r.tier === tier);
            if (reward && !this._data.rewardsClaimed.includes(tier)) {
                firstTimeReward = reward;
                this._data.rewardsClaimed.push(tier);
            }
        }

        const result: RankChangeResult = {
            promoted,
            demoted: false,
            tierChanged,
            newRankDisplay: this.displayText,
            firstTimeReward,
        };

        if (this.onRankChange) this.onRankChange(result);
        return result;
    }

    /** 排位赛失败 */
    reportLoss(): RankChangeResult {
        const config = RANK_TIER_CONFIGS[this._data.tierIndex];
        this._data.stars -= config.losStars;

        let demoted = false;
        let tierChanged = false;

        // 检查降级
        if (this._data.stars < 0) {
            if (this._data.division < config.divisions - 1) {
                // 小段降级（I→II→III）
                this._data.division++;
                // 降到下一小段的满星-1
                this._data.stars = config.starsPerDivision - 1;
                demoted = true;
            } else if (config.canDemote && this._data.tierIndex > 0) {
                // 大段降级
                this._data.tierIndex--;
                const prevConfig = RANK_TIER_CONFIGS[this._data.tierIndex];
                this._data.division = 0; // 降到上一段位最高小段
                this._data.stars = prevConfig.starsPerDivision - 1;
                demoted = true;
                tierChanged = true;
            } else {
                // 不能再降（青铜/白银保底）
                this._data.stars = 0;
            }
        }

        const result: RankChangeResult = {
            promoted: false,
            demoted,
            tierChanged,
            newRankDisplay: this.displayText,
            firstTimeReward: null,
        };

        if (this.onRankChange) this.onRankChange(result);
        return result;
    }
}
