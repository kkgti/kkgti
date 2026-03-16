/**
 * HurtState.ts - 受击状态
 * 被攻击命中后进入，执行击退和硬直
 * 受击获得能量（+15，翻盘机制）
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';
import { AttackConfig } from '../../data/AttackConfig';
import { EventBus, GameEvents } from '../../core/EventBus';
import { angleToDirection } from '../../utils/MathUtils';

export class HurtState extends State<IFighter> {
    private _stunDuration: number = 0;
    private _attackData: AttackConfig | null = null;
    private _pendingTransition: string | null = null;

    constructor() {
        super(StateId.HURT);
    }

    /** 配置本次受击参数（由碰撞系统在转换前设置） */
    setAttackData(data: AttackConfig): void {
        this._attackData = data;
    }

    onEnter(): void {
        super.onEnter();
        const ctx = this.context;
        this._pendingTransition = null;

        if (!this._attackData) {
            // 安全回退
            ctx.stateMachine.changeState(StateId.IDLE);
            return;
        }

        const atk = this._attackData;
        this._stunDuration = atk.stunDuration;

        // 击退
        const dir = ctx.facingRight ? -1 : 1; // 被击退方向（远离攻击者）
        const knockDir = angleToDirection(atk.knockbackAngle);
        ctx.velocity.x = knockDir.x * atk.knockbackForce * dir;
        ctx.velocity.y = knockDir.y * atk.knockbackForce;

        // 受击获得能量（翻盘机制）
        ctx.energy.addEnergy(ctx.config.energyOnHurt);

        ctx.playAnimation('hurt');

        // 标记待转换状态（不在 onEnter 中立即转换，让击退速度生效至少一帧）
        if (atk.launches) {
            this._pendingTransition = StateId.LAUNCHED;
        } else if (atk.causesKnockdown) {
            this._pendingTransition = StateId.KNOCKDOWN;
        } else if (ctx.health.isDead()) {
            this._pendingTransition = StateId.DEATH;
        }
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;

        // 速度衰减
        ctx.velocity.x *= 0.9;

        // 延迟转换：第一帧后执行（让击退至少生效一帧）
        if (this._pendingTransition && this.frameCount >= 2) {
            ctx.stateMachine.changeState(this._pendingTransition);
            return;
        }

        // 硬直结束 → 回 idle
        if (this.elapsed >= this._stunDuration) {
            if (ctx.health.isDead()) {
                ctx.stateMachine.changeState(StateId.DEATH);
            } else {
                ctx.stateMachine.changeState(StateId.IDLE);
            }
        }
    }

    onExit(): void {
        this._attackData = null;
        this._pendingTransition = null;
    }
}
