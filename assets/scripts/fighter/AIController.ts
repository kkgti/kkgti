/**
 * AIController.ts - AI 三层决策系统
 *
 * Layer 1: 意图 (Intention) — 每1.5-4.0s切换
 *   PRESSURE / BAIT / THROW_MIX / RETREAT / NEUTRAL
 *
 * Layer 2: 动量 (Momentum) — 每次命中/被击更新 [-1.0, +1.0]
 *   影响意图内的具体行动概率
 *
 * Layer 3: 记忆 (Memory) — 观察玩家习惯
 *   前滚/后滚/连按/投技/防御频率，动态调整应对策略
 */

import { IInputProvider } from './Fighter';
import { IFighter, InputState, StateId } from './states/FighterStateTypes';
import { randomRange, randomInt, clamp } from '../utils/MathUtils';
import { AIDifficulty, AILevelParams, AI_LEVEL_CONFIGS } from '../data/AILevelConfig';

// ---- 意图类型 ----
const enum AIIntention {
    PRESSURE = 0,    // 压制
    BAIT = 1,        // 引诱
    THROW_MIX = 2,   // 投技混合
    RETREAT = 3,     // 后退
    NEUTRAL = 4,     // 中立
}

// ---- AI 模式（基于HP） ----
const enum AIMode {
    NORMAL = 0,      // >60% HP
    DEFENSIVE = 1,   // 30-60% HP
    AGGRESSIVE = 2,  // <30% HP
}

// ---- 意图概率分布 ----
const INTENTION_WEIGHTS: Record<AIMode, number[]> = {
    [AIMode.NORMAL]:     [25, 20, 15, 15, 25], // 均衡
    [AIMode.DEFENSIVE]:  [15, 25, 20, 20, 20], // 偏防
    [AIMode.AGGRESSIVE]: [40, 20, 20, 10, 10], // 偏攻
};

// ---- 防御率 ----
const BLOCK_RATES: Record<AIMode, number> = {
    [AIMode.NORMAL]: 0.30,
    [AIMode.DEFENSIVE]: 0.60,
    [AIMode.AGGRESSIVE]: 0.10,
};

export class AIController implements IInputProvider {
    // 难度配置
    private _params: AILevelParams;

    // Layer 1: 意图
    private _intention: AIIntention = AIIntention.NEUTRAL;
    private _intentionTimer: number = 0;
    private _intentionDuration: number = 2.0;

    // Layer 2: 动量
    private _momentum: number = 0;     // [-1.0, +1.0]

    // Layer 3: 记忆
    private _memory = {
        spam: 0,        // 玩家连续攻击计数
        block: 0,       // 频繁防御
        throw: 0,       // 频繁投技
        fwd_roll: 0,    // 前滚起身
        back_roll: 0,   // 后滚起身
    };
    private static readonly MEMORY_DECAY = 0.2;  // /秒
    private static readonly MEMORY_MAX = 5.0;

    // 行为计时
    private _actionCooldown: number = 0;   // 攻击冷却（仅阻止攻击/投技/必杀）
    private _dashCooldown: number = 0;     // 冲刺冷却（防止连续瞬移）
    private _hesitateTimer: number = 0;


    constructor(difficulty: AIDifficulty = AIDifficulty.NORMAL) {
        this._params = AI_LEVEL_CONFIGS[difficulty];
    }

    /** 运行时切换难度 */
    setDifficulty(difficulty: AIDifficulty): void {
        this._params = AI_LEVEL_CONFIGS[difficulty];
    }

    // 当前决策输出
    private _output: InputState = {
        moveX: 0, moveY: 0, jump: false,
        light: false, heavy: false, special: false, throw: false, dash: false,
    };

    getInput(fighter: IFighter): InputState {
        // 重置输出
        this._output.moveX = 0;
        this._output.moveY = 0;
        this._output.jump = false;
        this._output.light = false;
        this._output.heavy = false;
        this._output.special = false;
        this._output.throw = false;
        this._output.dash = false;

        if (!fighter.opponent) return this._output;

        const dt = 1 / 60; // 逻辑帧步长
        const opponent = fighter.opponent;
        const distance = fighter.getDistanceToOpponent();
        const myHP = fighter.health.getHPPercent();
        const mode = this._getMode(myHP);

        // 更新计时器
        this._actionCooldown = Math.max(0, this._actionCooldown - dt);
        this._dashCooldown = Math.max(0, this._dashCooldown - dt);
        this._hesitateTimer = Math.max(0, this._hesitateTimer - dt);
        this._decayMemory(dt);

        // Layer 1: 意图切换
        this._intentionTimer += dt;
        if (this._intentionTimer >= this._intentionDuration) {
            this._switchIntention(mode);
        }

        // 犹豫（概率由难度配置决定）
        if (this._hesitateTimer > 0) return this._output;
        if (Math.random() < this._params.hesitateChancePerFrame) {
            this._hesitateTimer = randomRange(this._params.hesitateMin, this._params.hesitateMax);
            return this._output;
        }

        // ---- 优先级决策树 ----

        const oppState = opponent.stateMachine.currentStateId;
        const canAttack = this._actionCooldown <= 0;
        const canDash = this._dashCooldown <= 0;

        // 4. 预判防御（识别攻击前摇，准确率由难度决定）— 不受冷却影响
        if (this._isInStartup(oppState) && Math.random() < this._params.readAccuracy) {
            this._output.moveX = fighter.facingRight ? -1 : 1; // 按住后方向=防御
            return this._output;
        }

        // 以下需要攻击冷却结束
        if (canAttack) {
            // 1. 对手倒地 → 起身压制
            if (oppState === StateId.KNOCKDOWN) {
                this._doOkizeme(fighter, distance, canDash);
                return this._output;
            }

            // 2. 对手跳跃 → 对空
            if (oppState === StateId.JUMP || oppState === StateId.FALL) {
                if (distance < 120) {
                    this._output.heavy = true; // 对空重击
                    this._actionCooldown = 0.3;
                    return this._output;
                }
            }

            // 3. 对手攻击后摇 → 惩罚
            if (this._isInRecovery(oppState) && distance < 80) {
                this._output.light = true;
                this._actionCooldown = 0.15;
                return this._output;
            }
        }

        // 5. 主决策（基于意图）— 内部区分移动和攻击
        this._executeIntention(fighter, distance, mode, canAttack, canDash);

        return this._output;
    }

    // ---- 动量更新（由碰撞系统外部调用） ----

    onHitOpponent(): void {
        this._momentum = clamp(this._momentum + 0.3, -1, 1);
    }

    onGotHit(): void {
        this._momentum = clamp(this._momentum - 0.4, -1, 1);
    }

    onBlockedAttack(): void {
        this._momentum = clamp(this._momentum + 0.15, -1, 1);
    }

    onThrowSuccess(): void {
        this._momentum = clamp(this._momentum + 0.5, -1, 1);
    }

    // ---- 记忆更新（由碰撞系统外部调用） ----

    recordPlayerAction(type: keyof typeof this._memory): void {
        this._memory[type] = Math.min(AIController.MEMORY_MAX, this._memory[type] + 1.0);
    }

    // ---- 内部方法 ----

    private _getMode(hpPercent: number): AIMode {
        if (hpPercent > 0.6) return AIMode.NORMAL;
        if (hpPercent > 0.3) return AIMode.DEFENSIVE;
        return AIMode.AGGRESSIVE;
    }

    private _switchIntention(mode: AIMode): void {
        this._intentionTimer = 0;
        this._intentionDuration = randomRange(1.5, 4.0);

        // 加权随机选择
        const weights = INTENTION_WEIGHTS[mode];
        const total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        for (let i = 0; i < weights.length; i++) {
            r -= weights[i];
            if (r <= 0) {
                this._intention = i;
                return;
            }
        }
        this._intention = AIIntention.NEUTRAL;
    }

    private _executeIntention(fighter: IFighter, distance: number, mode: AIMode, canAttack: boolean, canDash: boolean): void {
        const blockRate = (BLOCK_RATES[mode] + (this._memory.spam > 3.0 ? 0.2 : 0)) * this._params.blockRateMultiplier;
        const fwd = fighter.facingRight ? 1 : -1;
        const back = -fwd;

        switch (this._intention) {
            case AIIntention.PRESSURE:
                if (distance < 60 && canAttack) {
                    // 近距离攻击
                    if (Math.random() < 0.6) {
                        this._output.light = true;
                    } else {
                        this._output.heavy = true;
                    }
                    this._actionCooldown = 0.25;
                } else {
                    // 接近：优先步行，偶尔冲刺
                    this._output.moveX = fwd;
                    if (canDash && distance > 200 && Math.random() < 0.02) {
                        this._output.dash = true;
                        this._dashCooldown = 0.6;
                    }
                }
                break;

            case AIIntention.BAIT:
                if (distance < 100) {
                    // 后退诱骗
                    this._output.moveX = back;
                } else {
                    // 小碎步前进
                    this._output.moveX = fwd;
                }
                break;

            case AIIntention.THROW_MIX:
                if (distance < 40 && canAttack) {
                    // 投技
                    this._output.throw = true;
                    this._actionCooldown = 0.4;
                } else if (distance < 120) {
                    // 步行接近投技距离
                    this._output.moveX = fwd;
                } else {
                    // 远距离偶尔冲刺接近
                    this._output.moveX = fwd;
                    if (canDash && Math.random() < 0.015) {
                        this._output.dash = true;
                        this._dashCooldown = 0.8;
                    }
                }
                break;

            case AIIntention.RETREAT:
                this._output.moveX = back; // 后退
                // 偶尔后闪
                if (canDash && distance < 80 && Math.random() < 0.01) {
                    this._output.dash = true;
                    this._dashCooldown = 0.6;
                }
                break;

            case AIIntention.NEUTRAL:
                // 间距管理：维持中距离
                if (distance > 140) {
                    this._output.moveX = fwd;
                } else if (distance < 60) {
                    if (canAttack && Math.random() < 0.4) {
                        this._output.light = true;
                        this._actionCooldown = 0.2;
                    } else {
                        this._output.moveX = back;
                    }
                }
                // 中距离(60~140)不移动，保持间距
                break;
        }

        // 能量消费决策（概率受难度乘数影响）
        if (canAttack) {
            if (fighter.energy.canUseSuper() && distance < 100 && Math.random() < 0.15 * this._params.energyUseMultiplier) {
                this._output.special = true;
                this._output.light = false;
                this._output.heavy = false;
                this._actionCooldown = 0.5;
            } else if (fighter.energy.canUseEX() && distance < 80 && Math.random() < 0.2 * this._params.energyUseMultiplier) {
                this._output.special = true;
                this._output.light = false;
                this._output.heavy = false;
                this._actionCooldown = 0.35;
            }
        }
    }

    private _doOkizeme(fighter: IFighter, distance: number, canDash: boolean): void {
        const fwd = fighter.facingRight ? 1 : -1;
        if (distance > 100) {
            // 步行接近
            this._output.moveX = fwd;
            return;
        }
        // 预判起身选项（准确率由难度决定）
        const r = Math.random();
        if (r < this._params.okizemeAccuracy * 0.67) {
            // 预判前滚 → 前移等待
            this._output.moveX = fwd;
        } else if (r < 0.7) {
            // 蹲守
            this._output.heavy = true;
            this._actionCooldown = 0.3;
        } else {
            // 投技压制
            this._output.throw = true;
            this._actionCooldown = 0.3;
        }
    }

    private _isInRecovery(stateId: string): boolean {
        // 攻击类状态的后摇期
        return stateId.startsWith('attack_') || stateId === StateId.THROW;
    }

    private _isInStartup(stateId: string): boolean {
        return stateId.startsWith('attack_');
    }

    private _decayMemory(dt: number): void {
        const decay = AIController.MEMORY_DECAY * dt;
        for (const key of Object.keys(this._memory) as (keyof typeof this._memory)[]) {
            this._memory[key] = Math.max(0, this._memory[key] - decay);
        }
        // 动量自然衰减
        if (this._momentum > 0) {
            this._momentum = Math.max(0, this._momentum - 0.15 * dt);
        } else if (this._momentum < 0) {
            this._momentum = Math.min(0, this._momentum + 0.15 * dt);
        }
    }
}
