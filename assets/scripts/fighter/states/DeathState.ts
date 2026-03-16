/**
 * DeathState.ts - 死亡/KO 状态
 * 角色被击倒后的终结状态，无法退出
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';
import { EventBus, GameEvents } from '../../core/EventBus';

export class DeathState extends State<IFighter> {
    constructor() {
        super(StateId.DEATH);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        ctx.velocity.x = 0;
        ctx.velocity.y = 0;
        ctx.hitBoxManager.deactivateAllHitBoxes();
        ctx.playAnimation('death');

        // KO 事件由 CollisionSystem → FightManager.notifyKO() 统一发射
        // DeathState 只负责冻结角色，不重复发射 KO 事件
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        // 冻结，不做任何事
    }

    canExit(): boolean {
        return false; // 死亡不可退出（回合重置时由外部强制重置状态机）
    }
}
