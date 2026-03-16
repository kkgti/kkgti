/**
 * AttackState.ts - 攻击状态基类
 * 处理攻击的三个阶段: startup → active → recovery
 * 包含前冲位移(lunge)、软停(soft stop)、输入缓冲、HCC命中确认
 */

import { State } from '../../core/State';
import { IFighter, StateId } from './FighterStateTypes';
import { AttackConfig } from '../../data/AttackConfig';
import { EventBus, GameEvents } from '../../core/EventBus';
import { InputAction } from '../../utils/InputPriority';

export enum AttackPhase {
    STARTUP = 0,    // 前摇（hitbox 未激活）
    ACTIVE = 1,     // 激活帧（hitbox 存在）
    RECOVERY = 2,   // 后摇
}

export class AttackState extends State<IFighter> {
    protected attackData: AttackConfig;
    protected phase: AttackPhase = AttackPhase.STARTUP;
    protected hasHit: boolean = false;         // 本次攻击是否已命中
    protected hasHitboxActivated: boolean = false;
    /** 连招中下一个可跳转的状态（如 light_1 → light_2） */
    protected nextComboState: string | null = null;
    /** HCC 可跳转的状态 */
    protected hccTargetState: string | null = null;
    private _lungeApplied: boolean = false;

    constructor(stateId: string, attackData: AttackConfig, nextCombo: string | null = null, hccTarget: string | null = null) {
        super(stateId);
        this.attackData = attackData;
        this.nextComboState = nextCombo;
        this.hccTargetState = hccTarget;
    }

    onEnter(): void {
        super.onEnter();
        this.phase = AttackPhase.STARTUP;
        this.hasHit = false;
        this.hasHitboxActivated = false;
        this._lungeApplied = false;

        const ctx = this.context;

        // 软停: 保留30%惯性
        ctx.velocity.x *= 0.3;

        ctx.hitConfirmed = false;
        ctx.playAnimation(this.stateId);
    }

    logicUpdate(dt: number): void {
        super.logicUpdate(dt);
        const ctx = this.context;

        // ---- 阶段转换 ----
        if (this.phase === AttackPhase.STARTUP && this.elapsed >= this.attackData.hitboxStart) {
            this.phase = AttackPhase.ACTIVE;
            this._activateHitbox();
        }
        if (this.phase === AttackPhase.ACTIVE && this.elapsed >= this.attackData.hitboxEnd) {
            this.phase = AttackPhase.RECOVERY;
            ctx.hitBoxManager.deactivateAllHitBoxes();
        }

        // ---- 前冲位移 (Lunge) ----
        if (this.phase === AttackPhase.STARTUP || this.phase === AttackPhase.ACTIVE) {
            const dir = ctx.facingRight ? 1 : -1;
            if (!this._lungeApplied) {
                ctx.velocity.x = this.attackData.lungeSpeed * dir;
                this._lungeApplied = true;
            } else {
                // 衰减到 30%
                const target = this.attackData.lungeSpeed * 0.3 * dir;
                const speed = Math.abs(ctx.velocity.x);
                const targetSpeed = Math.abs(target);
                if (speed > targetSpeed) {
                    ctx.velocity.x = target;
                }
            }
        }

        // ---- 后摇阶段允许 40% 移速输入 ----
        if (this.phase === AttackPhase.RECOVERY) {
            const input = ctx.getInput();
            ctx.velocity.x = input.moveX * ctx.config.moveSpeed * 0.4;
        }

        // ---- HCC 命中确认取消 ----
        if (this.hasHit && this.hccTargetState && ctx.hitConfirmed) {
            const hccWindow = ctx.config.hccWindow;
            if (this.elapsed - ctx.lastHitTime <= hccWindow) {
                const input = ctx.getInput();
                if (input.heavy) {
                    ctx.stateMachine.changeState(this.hccTargetState);
                    return;
                }
            }
        }

        // ---- 输入缓冲（后摇最后80ms） ----
        if (this.phase === AttackPhase.RECOVERY) {
            const timeLeft = this.attackData.totalDuration - this.elapsed;
            if (timeLeft <= ctx.config.inputBufferWindow / 1000) {
                this._bufferInput(ctx);
            }
        }

        // ---- 攻击结束 ----
        if (this.elapsed >= this.attackData.totalDuration) {
            this._onAttackEnd();
        }
    }

    onExit(): void {
        this.context.hitBoxManager.deactivateAllHitBoxes();
    }

    /** 外部调用：命中通知 */
    onHitConfirmed(): void {
        this.hasHit = true;
        this.context.hitConfirmed = true;
        this.context.lastHitTime = this.elapsed;
    }

    protected _activateHitbox(): void {
        if (this.hasHitboxActivated) return;
        this.hasHitboxActivated = true;

        // 激活攻击判定框（偏移值根据攻击类型调整）
        const dir = this.context.facingRight ? 1 : -1;
        this.context.hitBoxManager.activateHitBox(this.stateId, {
            offsetX: 40 * dir,
            offsetY: 10,
            width: 50,
            height: 40,
        });
    }

    private _bufferInput(ctx: IFighter): void {
        const input = ctx.getInput();
        const now = this.elapsed * 1000; // 转ms
        if (input.special) ctx.inputBuffer.bufferInput(InputAction.SPECIAL, now);
        else if (input.throw) ctx.inputBuffer.bufferInput(InputAction.THROW, now);
        else if (input.heavy) ctx.inputBuffer.bufferInput(InputAction.HEAVY, now);
        else if (input.light) ctx.inputBuffer.bufferInput(InputAction.LIGHT, now);
    }

    private _onAttackEnd(): void {
        const ctx = this.context;
        const sm = ctx.stateMachine;

        // 消费缓冲
        const buffered = ctx.inputBuffer.consumeBuffer(this.elapsed * 1000);

        // 连招路线
        if (buffered === InputAction.LIGHT && this.nextComboState) {
            sm.changeState(this.nextComboState);
            return;
        }
        if (buffered === InputAction.HEAVY) {
            sm.changeState(StateId.ATTACK_HEAVY);
            return;
        }
        if (buffered === InputAction.SPECIAL) {
            if (ctx.energy.canUseSuper()) { sm.changeState(StateId.ATTACK_SUPER); return; }
            if (ctx.energy.canUseEX()) { sm.changeState(StateId.ATTACK_EX); return; }
        }
        if (buffered === InputAction.THROW) {
            sm.changeState(StateId.THROW);
            return;
        }

        // 无缓冲 → 回 idle
        sm.changeState(StateId.IDLE);
    }
}
