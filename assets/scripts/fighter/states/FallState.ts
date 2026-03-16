/**
 * FallState.ts - 下落状态
 * 着地后转入 IdleState
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';

export class FallState extends State<IFighter> {
    constructor() {
        super(StateId.FALL);
    }

    onEnter(): void {
        super.onEnter();
        this.context.playAnimation('fall');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;
        const input = ctx.getInput();
        const sm = ctx.stateMachine;

        // 重力
        ctx.velocity.y += ctx.config.gravity * dt;

        // 空中水平控制
        ctx.velocity.x = input.moveX * ctx.config.moveSpeed * ctx.config.airMoveSpeedRatio;

        // 着地检测
        if (ctx.isGrounded) {
            sm.changeState(StateId.IDLE);
            return;
        }

        // 空中攻击（每次跳跃限1次）
        if (ctx.airAttacksUsed < ctx.config.maxAirAttacks) {
            if (input.light) {
                sm.changeState(StateId.JUMP_ATTACK_LIGHT);
                return;
            }
            if (input.heavy) {
                sm.changeState(StateId.JUMP_ATTACK_HEAVY);
                return;
            }
        }
    }
}
