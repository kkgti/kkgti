/**
 * GuardCancelState.ts - 防御取消
 * 消耗50能量，中断防御硬直，推开对手，获得反击机会
 * 用途: 逃离角落压制
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';
import { EventBus, GameEvents } from '../../core/EventBus';

const GC_DURATION = 0.25;      // 动画时长
const GC_PUSH_DISTANCE = 120;  // 推开对手的距离

export class GuardCancelState extends State<IFighter> {
    constructor() {
        super(StateId.GUARD_CANCEL);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;

        ctx.guard.stopBlocking();
        if (!ctx.energy.useGuardCancel()) {
            // 能量不足，取消失败，回到idle
            ctx.stateMachine.changeState(StateId.IDLE);
            return;
        }
        ctx.isInvincible = true;
        ctx.velocity.x = 0;

        // 推开对手效果（通过事件通知碰撞系统）
        EventBus.instance.emit(GameEvents.GUARD_CANCEL, ctx, GC_PUSH_DISTANCE);

        ctx.playAnimation('block'); // 复用防御动画或专用
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);

        if (this.elapsed >= GC_DURATION) {
            this.context.isInvincible = false;
            this.context.stateMachine.changeState(StateId.IDLE);
        }
    }

    onExit(): void {
        this.context.isInvincible = false;
    }
}
