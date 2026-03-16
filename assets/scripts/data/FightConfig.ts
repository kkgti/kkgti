/**
 * FightConfig.ts - 回合/对战参数配置
 */

export interface HealThreshold {
    timeAbove: number;    // 剩余时间大于此值
    healPercent: number;  // 回复最大 HP 的百分比
}

export interface FightConfig {
    roundTime: number;             // 回合时间（秒）
    roundsToWin: number;           // 赢几局获胜（BO3=2）
    introDuration: number;         // INTRO 阶段时长
    koSlowmoDuration: number;      // KO 慢动作时长
    koTimeScale: number;           // KO 时间缩放
    roundTransitionTime: number;   // 回合间过渡时间

    // 胜者回血
    healThresholds: HealThreshold[];

    // 场地
    stageWidth: number;
    stageLeft: number;
    stageRight: number;
    cornerThreshold: number;       // 角落判定距离

    // 地面 Y 坐标
    groundY: number;
}

export const DEFAULT_FIGHT_CONFIG: FightConfig = {
    roundTime: 60,
    roundsToWin: 2,
    introDuration: 1.4,
    koSlowmoDuration: 2.0,
    koTimeScale: 0.1,
    roundTransitionTime: 0.4,

    healThresholds: [
        { timeAbove: 42, healPercent: 0.30 },
        { timeAbove: 30, healPercent: 0.25 },
        { timeAbove: 18, healPercent: 0.15 },
        { timeAbove: 0,  healPercent: 0.10 },
    ],

    stageWidth: 960,
    stageLeft: 160,
    stageRight: 1120,
    cornerThreshold: 10,

    groundY: 0,
};
