/**
 * KnockdownState.ts - 倒地与起身博弈（Okizeme）
 *
 * 阶段: FALL_DOWN(0.3s) → LYING(1.5s 读取起身输入) → GET_UP(0.4s)
 * 起身选项: 无输入=原地起身 / 按住下=延迟+0.8s / 按左右=起身翻滚(200px/s, 0.25s, 0.2s无敌)
 * 硬倒地: 连续倒地>3s 强制原地站立
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';

const enum KDPhase {
    FALL_DOWN = 0,   // 坠落动画
    LYING = 1,       // 躺地（读取起身输入）
    GET_UP = 2,      // 站立动画
    WAKEUP_ROLL = 3, // 起身翻滚
    DELAY_WAKEUP = 4,// 延迟起身
}

const FALL_DOWN_TIME = 0.3;
const LYING_TIME = 1.5;
const GET_UP_TIME = 0.4;
const DELAY_EXTRA = 0.8;
const ROLL_SPEED = 200;
const ROLL_DURATION = 0.25;
const ROLL_INVINCIBLE = 0.2;

export class KnockdownState extends State<IFighter> {
    private _phase: KDPhase = KDPhase.FALL_DOWN;
    private _phaseTimer: number = 0;
    private _knockdownDuration: number = 1.5;
    private _totalKDTime: number = 0;   // 用于硬倒地判定
    private _rollDirection: number = 0;

    constructor() {
        super(StateId.KNOCKDOWN);
    }

    /** 设置倒地时长（来自攻击配置） */
    setKnockdownDuration(duration: number): void {
        this._knockdownDuration = duration;
    }

    onEnter(): void {
        super.onEnter();
        this._phase = KDPhase.FALL_DOWN;
        this._phaseTimer = 0;
        this._rollDirection = 0;
        // 不清零 velocity.x — 保留来自 HurtState 的击退惯性，在 FALL_DOWN 阶段衰减
        this.context.playAnimation('knockdown');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;

        this._phaseTimer += dt;
        this._totalKDTime += dt;

        switch (this._phase) {
            case KDPhase.FALL_DOWN:
                // 击退惯性衰减
                ctx.velocity.x *= 0.85;
                if (this._phaseTimer >= FALL_DOWN_TIME) {
                    ctx.velocity.x = 0;
                    this._phase = KDPhase.LYING;
                    this._phaseTimer = 0;
                }
                break;

            case KDPhase.LYING: {
                const input = ctx.getInput();
                const isHardKD = this._totalKDTime > 3.0;

                if (!isHardKD) {
                    // 读取起身输入
                    if (input.moveX !== 0) {
                        // 起身翻滚
                        this._phase = KDPhase.WAKEUP_ROLL;
                        this._phaseTimer = 0;
                        this._rollDirection = input.moveX;
                        ctx.isInvincible = true;
                        ctx.playAnimation('wakeup_roll');
                        break;
                    }
                    if (input.moveY < 0) {
                        // 延迟起身
                        this._phase = KDPhase.DELAY_WAKEUP;
                        this._phaseTimer = 0;
                        break;
                    }
                }

                // 默认原地起身
                if (this._phaseTimer >= this._knockdownDuration) {
                    this._phase = KDPhase.GET_UP;
                    this._phaseTimer = 0;
                    ctx.playAnimation('idle'); // 起身动画
                }
                break;
            }

            case KDPhase.DELAY_WAKEUP:
                // 多等 0.8s 再起身
                if (this._phaseTimer >= DELAY_EXTRA) {
                    this._phase = KDPhase.GET_UP;
                    this._phaseTimer = 0;
                }
                break;

            case KDPhase.WAKEUP_ROLL:
                // 翻滚移动
                ctx.velocity.x = this._rollDirection * ROLL_SPEED;

                // 无敌帧控制
                if (this._phaseTimer >= ROLL_INVINCIBLE) {
                    ctx.isInvincible = false;
                }

                if (this._phaseTimer >= ROLL_DURATION) {
                    ctx.velocity.x = 0;
                    ctx.isInvincible = false;
                    this._phase = KDPhase.GET_UP;
                    this._phaseTimer = 0;
                }
                break;

            case KDPhase.GET_UP:
                if (this._phaseTimer >= GET_UP_TIME) {
                    this._totalKDTime = 0;
                    ctx.stateMachine.changeState(StateId.IDLE);
                }
                break;
        }
    }

    onExit(): void {
        this.context.isInvincible = false;
        this.context.velocity.x = 0;
    }
}
