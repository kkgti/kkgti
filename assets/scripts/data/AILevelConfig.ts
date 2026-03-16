/**
 * AILevelConfig.ts - AI难度配置
 * 简单/普通/困难三档，影响反应速度、读取准确率、犹豫率
 * 排位模式根据段位自动调整，练习模式固定为被动
 */

export enum AIDifficulty {
    EASY = 'easy',
    NORMAL = 'normal',
    HARD = 'hard',
    PASSIVE = 'passive',   // 练习模式：不反击
}

export interface AILevelParams {
    /** 反应延迟范围（秒），越大越慢 */
    hesitateMin: number;
    hesitateMax: number;
    /** 每帧触发犹豫的概率（60fps下） */
    hesitateChancePerFrame: number;
    /** 识别攻击前摇的准确率 */
    readAccuracy: number;
    /** 起身压制预判准确率 */
    okizemeAccuracy: number;
    /** 防御率乘数（应用于基础防御率） */
    blockRateMultiplier: number;
    /** 能量技使用概率乘数 */
    energyUseMultiplier: number;
    /** 最优间距管理（越高越聪明） */
    spacingIQ: number;
    /** 连招后追击概率 */
    followUpChance: number;
    /** 投技挣脱成功率 */
    techThrowRate: number;
    /** 目标：玩家胜率 */
    targetPlayerWinRate: number;
}

/** 难度配置表 — 需求文档 §4.7 */
export const AI_LEVEL_CONFIGS: Record<AIDifficulty, AILevelParams> = {
    [AIDifficulty.EASY]: {
        hesitateMin: 0.15,
        hesitateMax: 0.40,
        hesitateChancePerFrame: 0.0025,   // ~15%/秒
        readAccuracy: 0.40,
        okizemeAccuracy: 0.40,
        blockRateMultiplier: 0.6,
        energyUseMultiplier: 0.5,
        spacingIQ: 0.3,
        followUpChance: 0.2,
        techThrowRate: 0.15,
        targetPlayerWinRate: 0.70,
    },
    [AIDifficulty.NORMAL]: {
        hesitateMin: 0.10,
        hesitateMax: 0.25,
        hesitateChancePerFrame: 0.0013,   // ~8%/秒
        readAccuracy: 0.60,
        okizemeAccuracy: 0.60,
        blockRateMultiplier: 1.0,
        energyUseMultiplier: 1.0,
        spacingIQ: 0.6,
        followUpChance: 0.5,
        techThrowRate: 0.30,
        targetPlayerWinRate: 0.50,
    },
    [AIDifficulty.HARD]: {
        hesitateMin: 0.05,
        hesitateMax: 0.15,
        hesitateChancePerFrame: 0.0005,   // ~3%/秒
        readAccuracy: 0.75,
        okizemeAccuracy: 0.75,
        blockRateMultiplier: 1.4,
        energyUseMultiplier: 1.3,
        spacingIQ: 0.9,
        followUpChance: 0.7,
        techThrowRate: 0.50,
        targetPlayerWinRate: 0.30,
    },
    [AIDifficulty.PASSIVE]: {
        hesitateMin: 99,
        hesitateMax: 99,
        hesitateChancePerFrame: 1.0,      // 永远犹豫=不出手
        readAccuracy: 0,
        okizemeAccuracy: 0,
        blockRateMultiplier: 0,
        energyUseMultiplier: 0,
        spacingIQ: 0,
        followUpChance: 0,
        techThrowRate: 0,
        targetPlayerWinRate: 1.0,
    },
};
