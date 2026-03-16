/**
 * RankConfig.ts - 段位系统配置
 * 青铜→白银→黄金→钻石→宗师，每段位含3个小段+星数
 */

export enum RankTier {
    BRONZE = 'bronze',
    SILVER = 'silver',
    GOLD = 'gold',
    DIAMOND = 'diamond',
    MASTER = 'master',
}

export interface RankTierConfig {
    tier: RankTier;
    name: string;
    divisions: number;          // 小段数（III→II→I）
    starsPerDivision: number;   // 每小段升级所需星数
    winStars: number;           // 胜利获得星数
    losStars: number;           // 失败扣除星数（0=不掉）
    canDemote: boolean;         // 是否可以掉段
    /** 该段位匹配的AI难度 */
    aiDifficulty: string;       // AIDifficulty value
}

/** 段位首达奖励 — 需求文档 §14.5 */
export interface RankReward {
    tier: RankTier;
    coins: number;
    itemId?: string;            // 解锁的收藏品ID
}

/** 段位配置表 */
export const RANK_TIER_CONFIGS: RankTierConfig[] = [
    {
        tier: RankTier.BRONZE,
        name: '青铜',
        divisions: 3,
        starsPerDivision: 3,
        winStars: 1,
        losStars: 0,           // 青铜不掉星
        canDemote: false,
        aiDifficulty: 'easy',
    },
    {
        tier: RankTier.SILVER,
        name: '白银',
        divisions: 3,
        starsPerDivision: 3,
        winStars: 1,
        losStars: 1,
        canDemote: false,       // 白银不掉回青铜
        aiDifficulty: 'easy',
    },
    {
        tier: RankTier.GOLD,
        name: '黄金',
        divisions: 3,
        starsPerDivision: 4,
        winStars: 1,
        losStars: 1,
        canDemote: true,
        aiDifficulty: 'normal',
    },
    {
        tier: RankTier.DIAMOND,
        name: '钻石',
        divisions: 3,
        starsPerDivision: 5,
        winStars: 1,
        losStars: 1,
        canDemote: true,
        aiDifficulty: 'normal',
    },
    {
        tier: RankTier.MASTER,
        name: '宗师',
        divisions: 1,           // 宗师无小段
        starsPerDivision: 999,  // 无法再升
        winStars: 1,
        losStars: 1,
        canDemote: true,
        aiDifficulty: 'hard',
    },
];

/** 段位首达奖励 */
export const RANK_REWARDS: RankReward[] = [
    { tier: RankTier.SILVER, coins: 200, itemId: 'frame_silver' },
    { tier: RankTier.GOLD, coins: 500, itemId: 'frame_gold' },
    { tier: RankTier.DIAMOND, coins: 1000 },
    { tier: RankTier.MASTER, coins: 2000, itemId: 'skin_grandmaster' },
];

/** 获取段位显示文本，如 "黄金III ★★" */
export function getRankDisplayText(tierIndex: number, division: number, stars: number): string {
    if (tierIndex < 0 || tierIndex >= RANK_TIER_CONFIGS.length) return '未定级';
    const config = RANK_TIER_CONFIGS[tierIndex];
    const divisionText = config.divisions > 1
        ? ['I', 'II', 'III'][division] ?? ''
        : '';
    // 宗师段位不显示星数（starsPerDivision=999是哨兵值）
    const starText = config.starsPerDivision >= 999
        ? ''
        : '★'.repeat(Math.min(stars, config.starsPerDivision)) + '☆'.repeat(Math.max(0, config.starsPerDivision - stars));
    return `${config.name}${divisionText} ${starText}`.trim();
}
