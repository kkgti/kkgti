/**
 * GuardBreakState.ts - 架势崩溃
 * 架势槽归零触发, 1.0s完全无法行动
 * 视觉: 红色闪烁 + 摇晃 + 眩晕星
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';
import { EventBus, GameEvents } from '../../core/EventBus';

export class GuardBreakState extends State<IFighter> {
    constructor() {
        super(StateId.GUARD_BREAK);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        ctx.velocity.x = 0;
        ctx.guard.stopBlocking();
        ctx.playAnimation('guard_break');
        EventBus.instance.emit(GameEvents.GUARD_BREAK);
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);

        // 1.0s 硬直
        if (this.elapsed >= this.context.config.guardBreakStun) {
            this.context.stateMachine.changeState(StateId.IDLE);
        }
    }

    canExit(): boolean {
        // 硬直期间不可退出（除非被攻击强制打断）
        return this.elapsed >= this.context.config.guardBreakStun;
    }
}
