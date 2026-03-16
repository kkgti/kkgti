/**
 * DashState.ts - 前冲 / 后退步
 * 前冲: 280px/s, 0.2s, 0.15s无敌
 * 后退步: 200px/s, 0.15s, 全程无敌
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';

export class DashForwardState extends State<IFighter> {
    constructor() {
        super(StateId.DASH_FORWARD);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        const dir = ctx.facingRight ? 1 : -1;
        ctx.velocity.x = ctx.config.dashSpeed * dir;
        ctx.isInvincible = true;
        ctx.playAnimation('dash');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;

        // 无敌帧结束
        if (this.elapsed >= ctx.config.dashInvincible) {
            ctx.isInvincible = false;
        }

        // 冲刺结束
        if (this.elapsed >= ctx.config.dashDuration) {
            ctx.velocity.x = 0;
            ctx.stateMachine.changeState(StateId.IDLE);
        }
    }

    onExit(): void {
        this.context.isInvincible = false;
    }
}

export class DashBackwardState extends State<IFighter> {
    constructor() {
        super(StateId.DASH_BACKWARD);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        const dir = ctx.facingRight ? -1 : 1; // 后退方向
        ctx.velocity.x = ctx.config.backdashSpeed * dir;
        ctx.isInvincible = true; // 全程无敌
        ctx.playAnimation('dash');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;

        if (this.elapsed >= ctx.config.backdashDuration) {
            ctx.velocity.x = 0;
            ctx.stateMachine.changeState(StateId.IDLE);
        }
    }

    onExit(): void {
        this.context.isInvincible = false;
    }
}
