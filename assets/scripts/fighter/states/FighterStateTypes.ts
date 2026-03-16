/**
 * FighterStateTypes.ts - 角色状态类型定义与接口
 * 所有状态文件的共享依赖
 */

import { StateMachine } from '../../core/StateMachine';
import { HealthComponent } from '../components/HealthComponent';
import { GuardComponent } from '../components/GuardComponent';
import { EnergyComponent } from '../components/EnergyComponent';
import { ComboTracker } from '../components/ComboTracker';
import { HitBoxManager } from '../components/HitBoxManager';
import { PushBoxManager } from '../components/PushBoxManager';
import { InputBuffer } from '../../utils/InputPriority';
import { FighterConfig } from '../../data/FighterConfig';

// ---- 状态 ID 常量 ----
export const StateId = {
    IDLE: 'idle',
    RUN: 'run',
    JUMP: 'jump',
    FALL: 'fall',
    LANDING_LAG: 'landing_lag',  // 跳攻着陆硬直

    ATTACK_LIGHT_1: 'attack_light_1',
    ATTACK_LIGHT_2: 'attack_light_2',
    ATTACK_LIGHT_3: 'attack_light_3',
    ATTACK_HEAVY: 'attack_heavy',
    ATTACK_EX: 'attack_ex',
    ATTACK_SUPER: 'attack_super',

    JUMP_ATTACK_LIGHT: 'jump_attack_light',
    JUMP_ATTACK_HEAVY: 'jump_attack_heavy',

    HURT: 'hurt',
    LAUNCHED: 'launched',
    KNOCKDOWN: 'knockdown',

    BLOCK: 'block',
    GUARD_BREAK: 'guard_break',
    GUARD_CANCEL: 'guard_cancel',

    DASH_FORWARD: 'dash_forward',
    DASH_BACKWARD: 'dash_backward',

    THROW: 'throw_attack',
    THROW_TECH: 'throw_tech',

    AIR_RECOVERY: 'air_recovery',
    DEATH: 'death',
} as const;

// ---- 输入状态 ----
export interface InputState {
    moveX: number;    // -1=左, 0=无, 1=右
    moveY: number;    // -1=下, 0=无, 1=上
    jump: boolean;    // 跳跃（一次性触发，非持续）
    light: boolean;
    heavy: boolean;
    special: boolean;
    throw: boolean;
    dash: boolean;
}

// ---- Fighter 接口 ----
export interface IFighter {
    // 位置与物理
    position: { x: number; y: number };
    velocity: { x: number; y: number };
    prevPosition: { x: number; y: number };  // 上一帧位置（渲染插值用）
    facingRight: boolean;
    isGrounded: boolean;

    // 对手引用
    opponent: IFighter | null;

    // 组件
    health: HealthComponent;
    guard: GuardComponent;
    energy: EnergyComponent;
    combo: ComboTracker;
    hitBoxManager: HitBoxManager;
    pushBox: PushBoxManager;

    // 配置
    config: FighterConfig;

    // 输入
    inputBuffer: InputBuffer;
    airAttacksUsed: number;     // 本次跳跃已用空中攻击数

    // 状态机
    stateMachine: StateMachine<IFighter>;

    // 战斗标记
    isInvincible: boolean;      // 无敌帧标记
    hitConfirmed: boolean;      // 本次攻击是否已命中（用于HCC）
    isCounterHit: boolean;      // 反击命中标记
    lastHitTime: number;        // 上次命中时间

    // 方法
    getInput(): InputState;
    playAnimation(name: string): void;
    updateFacing(): void;       // 自动面朝对手
    isInCorner(): boolean;
    getDistanceToOpponent(): number;
}
