/**
 * JumpAttackState.ts - 空中攻击（跳攻轻/跳攻重）
 * 每次跳跃只允许1次，命中后不可追加空中连击
 * 落地有硬直帧（landingLag）
 */

import { AttackState, AttackPhase } from './AttackState';
import { ATTACK_DATA } from '../../data/AttackConfig';
import { StateId } from './FighterStateTypes';
import { LandingLagState } from './LandingLagState';

export class JumpAttackLightState extends AttackState {
    constructor() {
        super(StateId.JUMP_ATTACK_LIGHT, ATTACK_DATA.jump_light, null, null);
    }

    onEnter(): void {
        super.onEnter();
        this.context.airAttacksUsed++;
    }

    logicUpdate(dt: number): void {
        const ctx = this.context;

        // 持续应用重力
        ctx.velocity.y += ctx.config.gravity * dt;

        // 着地 → 进入落地硬直
        if (ctx.isGrounded) {
            ctx.hitBoxManager.deactivateAllHitBoxes();
            const lagState = ctx.stateMachine.getState(StateId.LANDING_LAG) as LandingLagState | undefined;
            if (lagState && this.attackData.landingLag > 0) {
                lagState.setLagFrames(this.attackData.landingLag);
                ctx.stateMachine.changeState(StateId.LANDING_LAG);
            } else {
                ctx.stateMachine.changeState(StateId.IDLE);
            }
            return;
        }

        // 调用父类的阶段管理（但跳过父类的移动/结束逻辑）
        this.elapsed += dt;
        this.frameCount++;

        // 阶段转换
        if (this.phase === AttackPhase.STARTUP && this.elapsed >= this.attackData.hitboxStart) {
            this.phase = AttackPhase.ACTIVE;
            this._activateHitbox();
        }
        if (this.phase === AttackPhase.ACTIVE && this.elapsed >= this.attackData.hitboxEnd) {
            this.phase = AttackPhase.RECOVERY;
            ctx.hitBoxManager.deactivateAllHitBoxes();
        }

        // 空中保持水平控制
        const input = ctx.getInput();
        ctx.velocity.x = input.moveX * ctx.config.moveSpeed * ctx.config.airMoveSpeedRatio;
    }
}

export class JumpAttackHeavyState extends AttackState {
    constructor() {
        super(StateId.JUMP_ATTACK_HEAVY, ATTACK_DATA.jump_heavy, null, null);
    }

    onEnter(): void {
        super.onEnter();
        this.context.airAttacksUsed++;
    }

    logicUpdate(dt: number): void {
        const ctx = this.context;
        ctx.velocity.y += ctx.config.gravity * dt;

        if (ctx.isGrounded) {
            ctx.hitBoxManager.deactivateAllHitBoxes();
            const lagState = ctx.stateMachine.getState(StateId.LANDING_LAG) as LandingLagState | undefined;
            if (lagState && this.attackData.landingLag > 0) {
                lagState.setLagFrames(this.attackData.landingLag);
                ctx.stateMachine.changeState(StateId.LANDING_LAG);
            } else {
                ctx.stateMachine.changeState(StateId.IDLE);
            }
            return;
        }

        this.elapsed += dt;
        this.frameCount++;

        if (this.phase === AttackPhase.STARTUP && this.elapsed >= this.attackData.hitboxStart) {
            this.phase = AttackPhase.ACTIVE;
            this._activateHitbox();
        }
        if (this.phase === AttackPhase.ACTIVE && this.elapsed >= this.attackData.hitboxEnd) {
            this.phase = AttackPhase.RECOVERY;
            ctx.hitBoxManager.deactivateAllHitBoxes();
        }

        const input = ctx.getInput();
        ctx.velocity.x = input.moveX * ctx.config.moveSpeed * ctx.config.airMoveSpeedRatio;
    }
}
