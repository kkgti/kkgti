/**
 * FighterConfig.ts - 角色基础数值配置
 */

export interface FighterConfig {
    // 基础属性
    maxHP: number;
    maxEnergy: number;
    maxGuard: number;
    moveSpeed: number;       // px/s
    jumpForce: number;       // 向上初速度（负值）
    gravity: number;         // 下落加速度

    // 能量获取
    energyOnHit: number;     // 命中获得
    energyOnHurt: number;    // 被击获得（翻盘机制）
    energyOnBlock: number;   // 防御获得

    // 架势
    guardRecoveryRate: number;   // 恢复速度/秒
    guardRecoveryDelay: number;  // 恢复延迟（秒）
    guardBreakStun: number;      // 崩溃硬直（秒）
    guardBreakRecovery: number;  // 崩溃后恢复值

    // 连招
    comboScalingRate: number;    // 每段递减率
    comboScalingMin: number;     // 最低缩放比
    comboResetTime: number;      // 无命中重置时间

    // 投技
    throwRange: number;
    throwTechWindow: number;     // 挣脱窗口（秒）

    // 冲刺
    dashSpeed: number;
    dashDuration: number;
    dashInvincible: number;
    backdashSpeed: number;
    backdashDuration: number;

    // HCC 命中确认取消
    hccWindow: number;

    // 输入缓冲
    inputBufferWindow: number;   // ms

    // 防御反击
    counterDamageMultiplier: number;
    counterWindow: number;       // 防御硬直后反击窗口（秒）

    // 防御
    blockStunBase: number;       // 基础防御硬直（秒）

    // 空中
    airMoveSpeedRatio: number;   // 空中移速比（相对地面）
    maxAirAttacks: number;       // 每次跳跃最大空中攻击数

    // 浮空
    launchGravityIncrement: number; // 每次追击重力增量
}

export const DEFAULT_FIGHTER_CONFIG: FighterConfig = {
    maxHP: 200,
    maxEnergy: 100,
    maxGuard: 100,
    moveSpeed: 220,
    jumpForce: -600,
    gravity: 1200,

    energyOnHit: 6,
    energyOnHurt: 15,
    energyOnBlock: 8,

    guardRecoveryRate: 12,
    guardRecoveryDelay: 1.5,
    guardBreakStun: 1.0,
    guardBreakRecovery: 30,

    comboScalingRate: 0.08,
    comboScalingMin: 0.20,
    comboResetTime: 2.0,

    throwRange: 30,
    throwTechWindow: 0.12,

    dashSpeed: 420,
    dashDuration: 0.2,
    dashInvincible: 0.15,
    backdashSpeed: 320,
    backdashDuration: 0.15,

    hccWindow: 0.15,
    inputBufferWindow: 80,

    counterDamageMultiplier: 1.2,
    counterWindow: 0.3,

    blockStunBase: 0.25,

    airMoveSpeedRatio: 0.7,
    maxAirAttacks: 1,

    launchGravityIncrement: 0.3,
};
