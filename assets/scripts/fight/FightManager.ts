/**
 * FightManager.ts - 回合与对战流程管理
 * 状态流转: INACTIVE → INTRO → ROUND_ACTIVE → ROUND_END → (循环) → FIGHT_END
 */

import { EventBus, GameEvents } from '../core/EventBus';
import { DEFAULT_FIGHT_CONFIG, FightConfig } from '../data/FightConfig';

export enum FightState {
    INACTIVE = 0,
    INTRO = 1,
    ROUND_ACTIVE = 2,
    ROUND_END = 3,
    FIGHT_END = 4,
    PAUSED = 5,
}

export interface RoundResult {
    winner: 'p1' | 'p2' | 'draw';
    p1HP: number;
    p2HP: number;
    duration: number;  // 回合用时
    isKO: boolean;
}

export class FightManager {
    private _state: FightState = FightState.INACTIVE;
    private _prevState: FightState = FightState.INACTIVE;  // 暂停前的状态
    private _config: FightConfig;

    // 回合
    private _currentRound: number = 1;
    private _p1Wins: number = 0;
    private _p2Wins: number = 0;
    private _roundTimer: number = 0;
    private _stateTimer: number = 0;    // 当前阶段内计时
    private _lastTickSecond: number = -1;  // 上次发出 COUNTDOWN_TICK 的秒数

    // 当前回合数据
    private _roundStartTime: number = 0;
    private _roundResults: RoundResult[] = [];

    // 外部回调
    /** 获取P1当前HP */
    getP1HP: (() => number) | null = null;
    /** 获取P2当前HP */
    getP2HP: (() => number) | null = null;
    /** 重置回合（位置/速度/架势） */
    onRoundReset: (() => void) | null = null;
    /** 胜者回血 */
    onWinnerHeal: ((winner: 'p1' | 'p2', healPercent: number) => void) | null = null;
    /** 时间缩放回调（用于KO慢动作） */
    onTimeScaleChange: ((scale: number) => void) | null = null;

    constructor(config: FightConfig = DEFAULT_FIGHT_CONFIG) {
        this._config = config;
    }

    // ---- Getters ----
    get state(): FightState { return this._state; }
    get currentRound(): number { return this._currentRound; }
    get p1Wins(): number { return this._p1Wins; }
    get p2Wins(): number { return this._p2Wins; }
    get roundTimer(): number { return this._roundTimer; }
    get roundResults(): ReadonlyArray<RoundResult> { return this._roundResults; }

    /** 回合是否激活（可以战斗） */
    isActive(): boolean {
        return this._state === FightState.ROUND_ACTIVE;
    }

    isPaused(): boolean {
        return this._state === FightState.PAUSED;
    }

    // ---- 控制方法 ----

    /** 开始对战 */
    startFight(): void {
        this._currentRound = 1;
        this._p1Wins = 0;
        this._p2Wins = 0;
        this._roundResults = [];
        this._enterState(FightState.INTRO);

        EventBus.instance.emit(GameEvents.FIGHT_START);
    }

    /** 通知 KO（某方HP归零） */
    notifyKO(loser: 'p1' | 'p2'): void {
        if (this._state !== FightState.ROUND_ACTIVE) return;

        const winner = loser === 'p1' ? 'p2' : 'p1';
        this._endRound(winner, true);
    }

    /** 暂停 */
    pause(): void {
        if (this._state === FightState.PAUSED || this._state === FightState.INACTIVE) return;
        this._prevState = this._state;
        this._state = FightState.PAUSED;
        EventBus.instance.emit(GameEvents.PAUSE);
    }

    /** 恢复 */
    resume(): void {
        if (this._state !== FightState.PAUSED) return;
        this._state = this._prevState;
        EventBus.instance.emit(GameEvents.RESUME);
    }

    /** 放弃（切后台超时等） */
    abort(): void {
        this._enterState(FightState.INACTIVE);
    }

    // ---- 更新 ----

    /** 逻辑帧更新 */
    logicUpdate(dt: number): void {
        if (this._state === FightState.PAUSED || this._state === FightState.INACTIVE) return;

        this._stateTimer += dt;

        switch (this._state) {
            case FightState.INTRO:
                if (this._stateTimer >= this._config.introDuration) {
                    this._enterState(FightState.ROUND_ACTIVE);
                    EventBus.instance.emit(GameEvents.ROUND_START, this._currentRound);
                }
                break;

            case FightState.ROUND_ACTIVE:
                this._roundTimer -= dt;
                if (this._roundTimer <= 0) {
                    this._roundTimer = 0;
                    this._onTimeUp();
                }
                // 仅在显示秒数变化时发送事件，避免每帧触发
                const sec = Math.ceil(this._roundTimer);
                if (sec !== this._lastTickSecond) {
                    this._lastTickSecond = sec;
                    EventBus.instance.emit(GameEvents.COUNTDOWN_TICK, sec);
                }
                break;

            case FightState.ROUND_END:
                if (this._stateTimer >= this._config.koSlowmoDuration) {
                    // 恢复时间缩放
                    if (this.onTimeScaleChange) this.onTimeScaleChange(1.0);
                    this._prepareNextRound();
                }
                break;

            case FightState.FIGHT_END:
                // 等待外部处理（显示结算画面等）
                break;
        }
    }

    // ---- 内部方法 ----

    private _enterState(state: FightState): void {
        this._state = state;
        this._stateTimer = 0;

        if (state === FightState.ROUND_ACTIVE) {
            this._roundTimer = this._config.roundTime;
            this._roundStartTime = this._config.roundTime;
            this._lastTickSecond = -1;  // 重置，确保新回合首帧触发
        }
    }

    private _onTimeUp(): void {
        const p1HP = this.getP1HP ? this.getP1HP() : 0;
        const p2HP = this.getP2HP ? this.getP2HP() : 0;

        let winner: 'p1' | 'p2' | 'draw';
        if (p1HP > p2HP) winner = 'p1';
        else if (p2HP > p1HP) winner = 'p2';
        else winner = 'draw';

        this._endRound(winner, false);
    }

    private _endRound(winner: 'p1' | 'p2' | 'draw', isKO: boolean): void {
        const result: RoundResult = {
            winner,
            p1HP: this.getP1HP ? this.getP1HP() : 0,
            p2HP: this.getP2HP ? this.getP2HP() : 0,
            duration: this._roundStartTime - this._roundTimer,
            isKO,
        };
        this._roundResults.push(result);

        if (winner === 'p1') this._p1Wins++;
        else if (winner === 'p2') this._p2Wins++;
        // draw 不计分

        // KO 慢动作
        if (isKO && this.onTimeScaleChange) {
            this.onTimeScaleChange(this._config.koTimeScale);
        }

        this._enterState(FightState.ROUND_END);

        EventBus.instance.emit(GameEvents.ROUND_END, result);

        if (isKO) {
            EventBus.instance.emit(GameEvents.KO, winner);
        }
    }

    private _prepareNextRound(): void {
        // 检查是否有人获胜
        if (this._p1Wins >= this._config.roundsToWin) {
            this._enterState(FightState.FIGHT_END);
            EventBus.instance.emit(GameEvents.FIGHT_END, 'p1', this._roundResults);
            return;
        }
        if (this._p2Wins >= this._config.roundsToWin) {
            this._enterState(FightState.FIGHT_END);
            EventBus.instance.emit(GameEvents.FIGHT_END, 'p2', this._roundResults);
            return;
        }

        // 胜者回血
        const lastResult = this._roundResults[this._roundResults.length - 1];
        if (lastResult.winner !== 'draw' && this.onWinnerHeal) {
            const remainingTime = this._config.roundTime - lastResult.duration;
            let healPercent = this._config.healThresholds[this._config.healThresholds.length - 1].healPercent;
            for (const threshold of this._config.healThresholds) {
                if (remainingTime > threshold.timeAbove) {
                    healPercent = threshold.healPercent;
                    break;
                }
            }
            this.onWinnerHeal(lastResult.winner, healPercent);
        }

        // 重置回合
        if (this.onRoundReset) this.onRoundReset();

        this._currentRound++;
        this._enterState(FightState.INTRO);

        EventBus.instance.emit(GameEvents.ROUND_TRANSITION, this._currentRound);
    }
}
