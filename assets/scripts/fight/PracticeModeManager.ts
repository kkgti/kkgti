/**
 * PracticeModeManager.ts - 练习模式
 * 无时间限制，AI不反击，显示帧数据/伤害/连招
 * 用于玩家熟悉操作和连招路线
 */

import { AIDifficulty } from '../data/AILevelConfig';

export interface PracticeHUDData {
    /** 当前帧状态ID */
    currentState: string;
    /** 当前动画帧 */
    frameInState: number;
    /** 上次命中伤害（原始） */
    lastRawDamage: number;
    /** 上次命中伤害（缩放后） */
    lastScaledDamage: number;
    /** 连招计数 */
    comboCount: number;
    /** 连招总伤害 */
    comboDamage: number;
    /** 当前连招缩放率 */
    comboScaling: number;
    /** AI 当前HP百分比 */
    aiHPPercent: number;
}

export class PracticeModeManager {
    private _hudData: PracticeHUDData = {
        currentState: '',
        frameInState: 0,
        lastRawDamage: 0,
        lastScaledDamage: 0,
        comboCount: 0,
        comboDamage: 0,
        comboScaling: 1.0,
        aiHPPercent: 1.0,
    };

    private _autoResetHP: boolean = true;
    private _resetDelay: number = 3.0;    // 停止攻击N秒后重置AI血量
    private _idleTimer: number = 0;
    private _resetPending: boolean = false;

    onHUDUpdate: ((data: PracticeHUDData) => void) | null = null;

    /** 练习模式AI固定被动 */
    get aiDifficulty(): AIDifficulty {
        return AIDifficulty.PASSIVE;
    }

    get hudData(): Readonly<PracticeHUDData> {
        return this._hudData;
    }

    get autoResetHP(): boolean { return this._autoResetHP; }
    set autoResetHP(v: boolean) { this._autoResetHP = v; }

    /** 每逻辑帧更新 */
    logicUpdate(dt: number, playerState: string, playerFrame: number, aiHPPercent: number): void {
        this._hudData.currentState = playerState;
        this._hudData.frameInState = playerFrame;
        this._hudData.aiHPPercent = aiHPPercent;

        // 自动回血逻辑
        if (aiHPPercent >= 1.0) {
            this._resetPending = false;
            this._idleTimer = 0;
        } else if (this._autoResetHP && !this._resetPending) {
            this._idleTimer += dt;
            if (this._idleTimer >= this._resetDelay) {
                this._resetPending = true;
                this._requestAIReset();
            }
        }

        if (this.onHUDUpdate) this.onHUDUpdate(this._hudData);
    }

    /** 记录命中数据（由碰撞系统调用） */
    recordHit(rawDamage: number, scaledDamage: number, comboCount: number, comboDamage: number): void {
        this._hudData.lastRawDamage = rawDamage;
        this._hudData.lastScaledDamage = scaledDamage;
        this._hudData.comboCount = comboCount;
        this._hudData.comboDamage = comboDamage;
        this._hudData.comboScaling = comboCount > 0
            ? Math.max(0.20, 1 - (comboCount - 1) * 0.08)
            : 1.0;
        this._idleTimer = 0; // 有攻击，重置空闲计时
    }

    /** 连招结束（超时断连） */
    onComboDropped(): void {
        // 保留最后的连招数据用于显示
        this._idleTimer = 0;
    }

    /** 外部回调：重置AI血量 */
    onResetAI: (() => void) | null = null;

    private _requestAIReset(): void {
        this._idleTimer = 0;
        this._hudData.comboCount = 0;
        this._hudData.comboDamage = 0;
        this._hudData.comboScaling = 1.0;
        if (this.onResetAI) this.onResetAI();
    }
}
