/**
 * SaveData.ts - 本地存档数据结构
 */

export interface LocalSaveData {
    // 玩家进度
    tutorialCompleted: boolean;
    totalFights: number;
    totalWins: number;
    currentWinStreak: number;
    bestWinStreak: number;
    bestCombo: number;
    bestDamage: number;

    // 货币与解锁
    coins: number;
    unlockedSkins: string[];
    equippedSkin: string;
    unlockedEffects: string[];
    equippedEffect: string;
    unlockedFrames: string[];
    equippedFrame: string;

    // 设置
    bgmVolume: number;
    sfxVolume: number;
    vibrationEnabled: boolean;

    // 每日状态
    lastLoginDate: string;
    dailyLoginStreak: number;
    dailyAdWatchCount: number;
    dailyFreeReviveUsed: boolean;

    // 合规
    privacyPolicyAccepted: boolean;
    privacyPolicyVersion: string;
    totalPlayTimeToday: number;
    lastPlayDate: string;

    // 成就
    achievementProgress: Record<string, number>;
    achievementClaimed: string[];

    // 排位
    rankTierIndex: number;
    rankDivision: number;
    rankStars: number;
    rankRewardsClaimed: string[];
}

/** 创建默认存档 */
export function createDefaultSaveData(): LocalSaveData {
    return {
        tutorialCompleted: false,
        totalFights: 0,
        totalWins: 0,
        currentWinStreak: 0,
        bestWinStreak: 0,
        bestCombo: 0,
        bestDamage: 0,

        coins: 0,
        unlockedSkins: [],
        equippedSkin: 'default',
        unlockedEffects: [],
        equippedEffect: 'default',
        unlockedFrames: [],
        equippedFrame: 'default',

        bgmVolume: 0.8,
        sfxVolume: 1.0,
        vibrationEnabled: true,

        lastLoginDate: '',
        dailyLoginStreak: 0,
        dailyAdWatchCount: 0,
        dailyFreeReviveUsed: false,

        privacyPolicyAccepted: false,
        privacyPolicyVersion: '',
        totalPlayTimeToday: 0,
        lastPlayDate: '',

        achievementProgress: {},
        achievementClaimed: [],

        rankTierIndex: 0,
        rankDivision: 2,
        rankStars: 0,
        rankRewardsClaimed: [],
    };
}
