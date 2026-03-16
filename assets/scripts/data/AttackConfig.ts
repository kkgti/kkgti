/**
 * AttackConfig.ts - 攻击数据接口与剑客角色攻击配置
 * 所有帧数据和伤害数值来自需求文档的数值速查表
 */

export interface AttackConfig {
    damage: number;            // 基础伤害
    blockDamage: number;       // 削血伤害（穿防）
    stunDuration: number;      // 硬直时间(秒)
    knockbackForce: number;    // 击退力度(px)
    knockbackAngle: number;    // 击退角度(度)，负值=上挑
    launches: boolean;         // 是否浮空
    launchForce: number;       // 浮空力度
    hitstopFrames: number;     // 顿帧数(60fps基准)
    hitboxStart: number;       // 判定开始时间(秒)
    hitboxEnd: number;         // 判定结束时间(秒)
    guardDamage: number;       // 架势伤害
    onBlockAdvantage: number;  // 防御后帧优势(帧，正=攻方有利)
    hitTier: number;           // 0=轻 1=重 2=超必杀/投
    causesKnockdown: boolean;  // 是否倒地
    knockdownDuration: number; // 倒地时间(秒)
    lungeSpeed: number;        // 攻击前冲速度
    shakeIntensity: number;    // 震屏强度
    shakeDuration: number;     // 震屏时长
    airUsable: boolean;        // 是否可空中使用
    landingLag: number;        // 空中攻击落地硬直(帧)
    totalDuration: number;     // 动画总时长(秒)
}

/** 剑客角色攻击数据 */
export const ATTACK_DATA: Record<string, AttackConfig> = {
    // ---- 轻击链 ----
    light_1: {
        damage: 10,
        blockDamage: 2,
        stunDuration: 0.2,
        knockbackForce: 80,
        knockbackAngle: -10,
        launches: false,
        launchForce: 0,
        hitstopFrames: 5,
        hitboxStart: 0.05,
        hitboxEnd: 0.13,
        guardDamage: 18,
        onBlockAdvantage: 2,
        hitTier: 0,
        causesKnockdown: false,
        knockdownDuration: 0,
        lungeSpeed: 100,
        shakeIntensity: 2.0,
        shakeDuration: 0.1,
        airUsable: false,
        landingLag: 0,
        totalDuration: 0.3,
    },
    light_2: {
        damage: 12,
        blockDamage: 2,
        stunDuration: 0.22,
        knockbackForce: 90,
        knockbackAngle: -10,
        launches: false,
        launchForce: 0,
        hitstopFrames: 5,
        hitboxStart: 0.05,
        hitboxEnd: 0.14,
        guardDamage: 18,
        onBlockAdvantage: 2,
        hitTier: 0,
        causesKnockdown: false,
        knockdownDuration: 0,
        lungeSpeed: 80,
        shakeIntensity: 2.0,
        shakeDuration: 0.1,
        airUsable: false,
        landingLag: 0,
        totalDuration: 0.32,
    },
    light_3: {
        damage: 14,
        blockDamage: 3,
        stunDuration: 0.25,
        knockbackForce: 100,
        knockbackAngle: -10,
        launches: false,
        launchForce: 0,
        hitstopFrames: 5,
        hitboxStart: 0.06,
        hitboxEnd: 0.16,
        guardDamage: 18,
        onBlockAdvantage: 2,
        hitTier: 0,
        causesKnockdown: false,
        knockdownDuration: 0,
        lungeSpeed: 60,
        shakeIntensity: 2.5,
        shakeDuration: 0.1,
        airUsable: false,
        landingLag: 0,
        totalDuration: 0.35,
    },

    // ---- 重击 ----
    heavy: {
        damage: 24,
        blockDamage: 4,
        stunDuration: 0.35,
        knockbackForce: 260,
        knockbackAngle: -20,
        launches: false,
        launchForce: 0,
        hitstopFrames: 7,
        hitboxStart: 0.12,
        hitboxEnd: 0.25,
        guardDamage: 28,
        onBlockAdvantage: -4,
        hitTier: 1,
        causesKnockdown: false,
        knockdownDuration: 0,
        lungeSpeed: 150,
        shakeIntensity: 4.0,
        shakeDuration: 0.2,
        airUsable: false,
        landingLag: 0,
        totalDuration: 0.5,
    },

    // ---- EX 重击 (50能量) ----
    ex_heavy: {
        damage: 30,
        blockDamage: 5,
        stunDuration: 0.4,
        knockbackForce: 340,
        knockbackAngle: -30,
        launches: true,
        launchForce: 300,
        hitstopFrames: 6,
        hitboxStart: 0.1,
        hitboxEnd: 0.22,
        guardDamage: 30,
        onBlockAdvantage: 0,
        hitTier: 1,
        causesKnockdown: false,
        knockdownDuration: 0,
        lungeSpeed: 180,
        shakeIntensity: 5.0,
        shakeDuration: 0.25,
        airUsable: false,
        landingLag: 0,
        totalDuration: 0.55,
    },

    // ---- 超必杀 (100能量) ----
    super_attack: {
        damage: 50,
        blockDamage: 8,
        stunDuration: 0.5,
        knockbackForce: 280,
        knockbackAngle: -25,
        launches: false,
        launchForce: 0,
        hitstopFrames: 8,
        hitboxStart: 0.15,
        hitboxEnd: 0.35,
        guardDamage: 12,
        onBlockAdvantage: 0,
        hitTier: 2,
        causesKnockdown: true,
        knockdownDuration: 2.0,
        lungeSpeed: 200,
        shakeIntensity: 6.0,
        shakeDuration: 0.25,
        airUsable: false,
        landingLag: 0,
        totalDuration: 0.7,
    },

    // ---- 投技 ----
    throw_attack: {
        damage: 22,
        blockDamage: 0,
        stunDuration: 0.4,
        knockbackForce: 200,
        knockbackAngle: 0,
        launches: false,
        launchForce: 0,
        hitstopFrames: 0,
        hitboxStart: 0.05,
        hitboxEnd: 0.12,
        guardDamage: 0,
        onBlockAdvantage: 0,
        hitTier: 2,
        causesKnockdown: true,
        knockdownDuration: 1.0,
        lungeSpeed: 0,
        shakeIntensity: 4.0,
        shakeDuration: 0.2,
        airUsable: false,
        landingLag: 0,
        totalDuration: 0.4,
    },

    // ---- 空中轻击 ----
    jump_light: {
        damage: 10,
        blockDamage: 2,
        stunDuration: 0.18,
        knockbackForce: 60,
        knockbackAngle: -5,
        launches: false,
        launchForce: 0,
        hitstopFrames: 4,
        hitboxStart: 0.05,
        hitboxEnd: 0.15,
        guardDamage: 15,
        onBlockAdvantage: 3,
        hitTier: 0,
        causesKnockdown: false,
        knockdownDuration: 0,
        lungeSpeed: 0,
        shakeIntensity: 2.0,
        shakeDuration: 0.1,
        airUsable: true,
        landingLag: 4,
        totalDuration: 0.25,
    },

    // ---- 空中重击 ----
    jump_heavy: {
        damage: 18,
        blockDamage: 3,
        stunDuration: 0.3,
        knockbackForce: 120,
        knockbackAngle: -15,
        launches: false,
        launchForce: 0,
        hitstopFrames: 6,
        hitboxStart: 0.08,
        hitboxEnd: 0.2,
        guardDamage: 22,
        onBlockAdvantage: -2,
        hitTier: 1,
        causesKnockdown: false,
        knockdownDuration: 0,
        lungeSpeed: 0,
        shakeIntensity: 3.5,
        shakeDuration: 0.15,
        airUsable: true,
        landingLag: 8,
        totalDuration: 0.35,
    },
};

/** 投技距离 */
export const THROW_RANGE = 30;

/** 投技空招后摇 */
export const THROW_WHIFF_DURATION = 0.4;

/** HCC 命中确认取消窗口 */
export const HCC_WINDOW = 0.15;
