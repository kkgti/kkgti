/**
 * IdleState.ts - 待机状态
 * 角色静止站立，可转换到所有基础行动
 */

import { State } from '../../core/State';
import { IFighter, StateId, InputState } from './FighterStateTypes';
import { InputAction } from '../../utils/InputPriority';

export class IdleState extends State<IFighter> {
    constructor() {
        super(StateId.IDLE);
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        ctx.velocity.x = 0;
        ctx.velocity.y = 0;
        ctx.airAttacksUsed = 0;  // 落地重置空中攻击计数
        ctx.playAnimation('idle');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;
        const input = ctx.getInput();
        const sm = ctx.stateMachine;

        ctx.updateFacing();

        // 判断"后方向"（面朝对手时按反方向 = 防御）
        const isHoldingBack = this._isHoldingBack(input);

        // ---- 输入检测（按优先级） ----

        // 特殊键（EX/超必杀）
        if (input.special) {
            if (ctx.energy.canUseSuper()) {
                sm.changeState(StateId.ATTACK_SUPER);
                return;
            } else if (ctx.energy.canUseEX()) {
                sm.changeState(StateId.ATTACK_EX);
                return;
            }
        }

        // 投技
        if (input.throw) {
            if (ctx.getDistanceToOpponent() <= ctx.config.throwRange) {
                sm.changeState(StateId.THROW);
                return;
            }
        }

        // 冲刺
        if (input.dash) {
            if (isHoldingBack) {
                sm.changeState(StateId.DASH_BACKWARD);
            } else {
                sm.changeState(StateId.DASH_FORWARD);
            }
            return;
        }

        // 攻击（重击优先于轻击）
        if (input.heavy) {
            sm.changeState(StateId.ATTACK_HEAVY);
            return;
        }
        if (input.light) {
            sm.changeState(StateId.ATTACK_LIGHT_1);
            return;
        }

        // 跳跃
        if (input.jump) {
            sm.changeState(StateId.JUMP);
            return;
        }

        // 防御（持续按住后方向 + 对手在攻击距离内）
        if (isHoldingBack && ctx.getDistanceToOpponent() < 180) {
            sm.changeState(StateId.BLOCK);
            return;
        }

        // 移动（包括远距离后退）
        if (input.moveX !== 0) {
            sm.changeState(StateId.RUN);
            return;
        }
    }

    private _isHoldingBack(input: InputState): boolean {
        if (!this.context.opponent) return false;
        const facingRight = this.context.facingRight;
        // 面朝右时，向左 = 后退 = 防御
        return (facingRight && input.moveX < 0) || (!facingRight && input.moveX > 0);
    }
}
