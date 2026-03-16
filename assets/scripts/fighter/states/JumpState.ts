/**
 * JumpState.ts - 跳跃上升状态
 * 到达最高点（velocity.y > 0）后转入 FallState
 * 空中限制：不可防御、不可投技、不可EX/超必杀、不可冲刺
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';

export class JumpState extends State<IFighter> {
    constructor() {
        super(StateId.JUMP);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        ctx.velocity.y = ctx.config.jumpForce; // -350 (向上)
        ctx.isGrounded = false;
        ctx.playAnimation('jump_up');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;
        const input = ctx.getInput();
        const sm = ctx.stateMachine;

        // 重力
        ctx.velocity.y += ctx.config.gravity * dt;

        // 空中水平控制（70%移速）
        ctx.velocity.x = input.moveX * ctx.config.moveSpeed * ctx.config.airMoveSpeedRatio;

        // 开始下落 → FallState
        if (ctx.velocity.y > 0) {
            sm.changeState(StateId.FALL);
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
