/**
 * RunState.ts - 移动状态
 */

import { State } from '../../core/State';
import { IFighter, StateId, InputState } from './FighterStateTypes';

export class RunState extends State<IFighter> {
    constructor() {
        super(StateId.RUN);
    }

    /** 当前是否在后退（用于切换动画） */
    private _wasBackward: boolean = false;

    onEnter(): void {
        super.onEnter();
        this._wasBackward = false;
        this.context.playAnimation('run');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;
        const input = ctx.getInput();
        const sm = ctx.stateMachine;

        ctx.updateFacing();

        const isHoldingBack = this._isHoldingBack(input);

        // 根据前进/后退切换动画
        if (isHoldingBack !== this._wasBackward) {
            this._wasBackward = isHoldingBack;
            ctx.playAnimation(isHoldingBack ? 'walk_backward' : 'run');
        }

        // 攻击优先于移动
        if (input.special) {
            if (ctx.energy.canUseSuper()) { sm.changeState(StateId.ATTACK_SUPER); return; }
            if (ctx.energy.canUseEX()) { sm.changeState(StateId.ATTACK_EX); return; }
        }
        if (input.throw && ctx.getDistanceToOpponent() <= ctx.config.throwRange) {
            sm.changeState(StateId.THROW); return;
        }
        if (input.dash) {
            sm.changeState(isHoldingBack ? StateId.DASH_BACKWARD : StateId.DASH_FORWARD); return;
        }
        if (input.heavy) { sm.changeState(StateId.ATTACK_HEAVY); return; }
        if (input.light) { sm.changeState(StateId.ATTACK_LIGHT_1); return; }
        if (input.jump) { sm.changeState(StateId.JUMP); return; }

        // 后退 = 防御（仅在对手近距离时）
        if (isHoldingBack && ctx.getDistanceToOpponent() < 180) {
            sm.changeState(StateId.BLOCK);
            return;
        }

        // 无方向输入 → 回 idle
        if (input.moveX === 0) {
            sm.changeState(StateId.IDLE);
            return;
        }

        // 移动
        ctx.velocity.x = input.moveX * ctx.config.moveSpeed;
    }

    onExit(): void {
        this.context.velocity.x = 0;
    }

    private _isHoldingBack(input: InputState): boolean {
        if (!this.context.opponent) return false;
        const fr = this.context.facingRight;
        return (fr && input.moveX < 0) || (!fr && input.moveX > 0);
    }
}
