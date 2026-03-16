/**
 * ThrowState.ts - 投技 & 投技挣脱
 * 投技: 30px距离，无法防御，22伤害，倒地1.0s
 * 挣脱: 被投后0.12s内按投技键
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';
import { ATTACK_DATA, THROW_RANGE, THROW_WHIFF_DURATION } from '../../data/AttackConfig';
import { EventBus, GameEvents } from '../../core/EventBus';

export class ThrowState extends State<IFighter> {
    private _hasGrabbed: boolean = false;
    private _isWhiffing: boolean = false;

    constructor() {
        super(StateId.THROW);
    }

    onEnter(): void {
        super.onEnter();
        this._hasGrabbed = false;
        this._isWhiffing = false;

        const ctx = this.context;
        ctx.velocity.x = 0;
        ctx.playAnimation('throw_attack');

        // 检查是否在投技范围内
        if (ctx.getDistanceToOpponent() > THROW_RANGE) {
            this._isWhiffing = true; // 空招
        }
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;

        if (this._isWhiffing) {
            // 空招后摇 0.4s
            if (this.elapsed >= THROW_WHIFF_DURATION) {
                ctx.stateMachine.changeState(StateId.IDLE);
            }
            return;
        }

        // 投技命中检测由 CollisionSystem._resolveThrows() 统一处理
        // ThrowState 只负责管理状态生命周期和空招惩罚
        if (!this._hasGrabbed && this.elapsed >= ATTACK_DATA.throw_attack.hitboxStart) {
            this._hasGrabbed = true;
        }

        // 投技动画结束
        if (this.elapsed >= ATTACK_DATA.throw_attack.totalDuration) {
            ctx.stateMachine.changeState(StateId.IDLE);
        }
    }

    onExit(): void {
        this._hasGrabbed = false;
        this._isWhiffing = false;
    }
}

/** 投技挣脱（双方弹开） */
export class ThrowTechState extends State<IFighter> {
    private static readonly PUSH_BACK = 80;     // 双方弹开距离
    private static readonly STUN = 0.2;         // 硬直时间

    constructor() {
        super(StateId.THROW_TECH);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;

        // 弹开
        const dir = ctx.facingRight ? -1 : 1;
        ctx.velocity.x = ThrowTechState.PUSH_BACK * dir / ThrowTechState.STUN;

        ctx.playAnimation('throw_tech');
        EventBus.instance.emit(GameEvents.THROW_TECH);
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);

        this.context.velocity.x *= 0.85; // 衰减

        if (this.elapsed >= ThrowTechState.STUN) {
            this.context.stateMachine.changeState(StateId.IDLE);
        }
    }
}
