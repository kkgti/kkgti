/**
 * AirRecoveryState.ts - 空中脱出
 * 浮空0.3s后按跳跃触发
 * 0.2s无敌 + 可控移动(80px/s水平, 120px/s垂直)
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';

const RECOVERY_DURATION = 0.2;
const HORIZONTAL_SPEED = 80;
const VERTICAL_SPEED = 120;

export class AirRecoveryState extends State<IFighter> {
    constructor() {
        super(StateId.AIR_RECOVERY);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        ctx.isInvincible = true;
        ctx.velocity.y = -VERTICAL_SPEED; // 微微上浮
        ctx.playAnimation('hurt'); // 复用或用专用动画
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;
        const input = ctx.getInput();

        // 可控移动
        ctx.velocity.x = input.moveX * HORIZONTAL_SPEED;

        // 重力
        ctx.velocity.y += ctx.config.gravity * dt;

        // 无敌帧结束
        if (this.elapsed >= RECOVERY_DURATION) {
            ctx.isInvincible = false;
        }

        // 着地或超时 → 下落
        if (ctx.isGrounded) {
            ctx.stateMachine.changeState(StateId.IDLE);
            return;
        }
        if (this.elapsed >= RECOVERY_DURATION) {
            ctx.stateMachine.changeState(StateId.FALL);
            return;
        }
    }

    onExit(): void {
        this.context.isInvincible = false;
    }
}
