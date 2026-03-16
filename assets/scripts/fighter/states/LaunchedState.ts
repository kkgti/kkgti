/**
 * LaunchedState.ts - 浮空状态
 * 被 launches=true 的攻击命中后进入
 * 重力缩放: 基础1.0x，每次追击+0.3x（防止无限浮空）
 * 空中脱出: 浮空0.3s后按跳跃键
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';

const AIR_RECOVERY_DELAY = 0.3;  // 脱出最早时机

export class LaunchedState extends State<IFighter> {
    private _gravityScale: number = 1.0;
    private _juggleCount: number = 0;

    constructor() {
        super(StateId.LAUNCHED);
    }

    /** 增加追击次数（增加重力防止无限浮空） */
    addJuggle(): void {
        this._juggleCount++;
        this._gravityScale = 1.0 + this._juggleCount * this.context.config.launchGravityIncrement;
    }

    onEnter(): void {
        super.onEnter();
        this.context.isGrounded = false;
        this.context.playAnimation('hurt'); // 复用受击动画
        this.addJuggle();
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;

        // 重力（带缩放）
        ctx.velocity.y += ctx.config.gravity * this._gravityScale * dt;

        // 空中脱出
        if (this.elapsed >= AIR_RECOVERY_DELAY) {
            const input = ctx.getInput();
            if (input.jump) { // 按跳跃键
                ctx.stateMachine.changeState(StateId.AIR_RECOVERY);
                return;
            }
        }

        // 着地
        if (ctx.isGrounded) {
            ctx.stateMachine.changeState(StateId.KNOCKDOWN);
            return;
        }
    }

    onExit(): void {
        // 不重置 juggleCount，整个连招期间累积
    }

    resetJuggle(): void {
        this._juggleCount = 0;
        this._gravityScale = 1.0;
    }
}
