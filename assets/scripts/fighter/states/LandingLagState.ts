/**
 * LandingLagState.ts - 跳攻着陆硬直
 * 跳攻落地后的硬直帧，期间无法行动
 * 硬直时长由 AttackConfig.landingLag 决定（帧数 → 秒）
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';
import { LOGIC_DT } from '../../core/GameLoop';

export class LandingLagState extends State<IFighter> {
    private _lagDuration: number = 0;  // 硬直时长（秒）

    constructor() {
        super(StateId.LANDING_LAG);
    }

    /** 外部在转换前设置硬直帧数 */
    setLagFrames(frames: number): void {
        this._lagDuration = frames * LOGIC_DT;
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        ctx.velocity.x = 0;
        ctx.hitBoxManager.deactivateAllHitBoxes();
        ctx.playAnimation('landing');
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);

        if (this.elapsed >= this._lagDuration) {
            this.context.stateMachine.changeState(StateId.IDLE);
        }
    }

    onExit(): void {
        this._lagDuration = 0;
    }
}
