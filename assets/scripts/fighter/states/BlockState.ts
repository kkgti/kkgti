/**
 * BlockState.ts - 防御状态
 * 背身防御（街霸式）：面向对手时按后方向 = 防御
 * 防御成功: 受 blockDamage(削血) + guardDamage(架势伤害)
 * 架势归零 → 架势崩溃
 */

import { State } from '../../core/State';
import { IFighter, StateId, InputState } from './FighterStateTypes';
import { AttackConfig } from '../../data/AttackConfig';
import { LOGIC_DT } from '../../core/GameLoop';

export class BlockState extends State<IFighter> {
    private _blockStunTimer: number = 0;
    private _inBlockStun: boolean = false;
    private _counterWindowTimer: number = 0;
    private _inCounterWindow: boolean = false;

    /** 最小防御持续时间，防止 idle↔block 震荡 */
    private static readonly MIN_BLOCK_TIME = 0.35;

    constructor() {
        super(StateId.BLOCK);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        ctx.velocity.x = 0;
        ctx.guard.startBlocking();
        this._blockStunTimer = 0;
        this._inBlockStun = false;
        this._counterWindowTimer = 0;
        this._inCounterWindow = false;
        ctx.playAnimation('block');
    }

    /** 被攻击命中时调用（由碰撞系统调用） */
    onBlocked(attackData: AttackConfig): void {
        const ctx = this.context;

        // 削血（不能致死）
        ctx.health.takeBlockDamage(attackData.blockDamage);

        // 架势伤害
        ctx.guard.takeGuardDamage(attackData.guardDamage);

        // 防御获得能量
        ctx.energy.addEnergy(ctx.config.energyOnBlock);

        // 架势崩溃检查
        if (ctx.guard.isBroken) {
            ctx.stateMachine.changeState(StateId.GUARD_BREAK);
            return;
        }

        // 进入防御硬直
        // 防御硬直 = 0.25s + (onBlockAdvantage × 1/60s)
        this._blockStunTimer = ctx.config.blockStunBase + (attackData.onBlockAdvantage * LOGIC_DT);
        this._inBlockStun = true;
        // 注意：BLOCK 事件由 CollisionSystem._resolveBlock 统一发射，
        // 此处不再重复 emit，避免监听者收到格式不一致的数据导致 TypeError
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;
        const input = ctx.getInput();

        // 防御硬直中
        if (this._inBlockStun) {
            this._blockStunTimer -= dt;

            // 防御硬直中可使用防御取消（50能量）
            if (input.special && ctx.energy.canUseEX()) {
                ctx.stateMachine.changeState(StateId.GUARD_CANCEL);
                return;
            }

            if (this._blockStunTimer <= 0) {
                this._inBlockStun = false;
                // 进入反击窗口
                this._inCounterWindow = true;
                this._counterWindowTimer = ctx.config.counterWindow; // 0.3s
            }
            return;
        }

        // 反击窗口（防御硬直结束后0.3s）
        if (this._inCounterWindow) {
            this._counterWindowTimer -= dt;
            if (input.light || input.heavy) {
                // 反击！设置反击标记（伤害×1.2）
                ctx.isCounterHit = true;
                if (input.heavy) {
                    ctx.stateMachine.changeState(StateId.ATTACK_HEAVY);
                } else {
                    ctx.stateMachine.changeState(StateId.ATTACK_LIGHT_1);
                }
                return;
            }
            if (this._counterWindowTimer <= 0) {
                this._inCounterWindow = false;
            }
        }

        // 检查是否还在持续防御（必须超过最小防御时间才能松手退出）
        const holdingBack = this._isHoldingBack(input);
        if (!holdingBack && this.elapsed >= BlockState.MIN_BLOCK_TIME) {
            ctx.stateMachine.changeState(StateId.IDLE);
            return;
        }

        // 防御中也可以响应投技、跳跃等
        if (input.throw && ctx.getDistanceToOpponent() <= ctx.config.throwRange) {
            ctx.stateMachine.changeState(StateId.THROW);
            return;
        }
        if (input.jump) {
            ctx.stateMachine.changeState(StateId.JUMP);
            return;
        }
    }

    onExit(): void {
        this.context.guard.stopBlocking();
        this.context.isCounterHit = false;
    }

    private _isHoldingBack(input: InputState): boolean {
        if (!this.context.opponent) return false;
        const fr = this.context.facingRight;
        return (fr && input.moveX < 0) || (!fr && input.moveX > 0);
    }
}
