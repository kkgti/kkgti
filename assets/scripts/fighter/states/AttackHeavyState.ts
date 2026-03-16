/**
 * AttackHeavyState.ts - 重击 / EX重击 / 超必杀 状态
 */

import { AttackState } from './AttackState';
import { ATTACK_DATA } from '../../data/AttackConfig';
import { StateId, IFighter } from './FighterStateTypes';
import { EventBus, GameEvents } from '../../core/EventBus';

/** 普通重击 */
export class AttackHeavyState extends AttackState {
    constructor() {
        super(StateId.ATTACK_HEAVY, ATTACK_DATA.heavy, null, null);
    }
}

/** EX 重击（消耗50能量，浮空） */
export class AttackEXState extends AttackState {
    constructor() {
        super(StateId.ATTACK_EX, ATTACK_DATA.ex_heavy, null, null);
    }

    canEnter(): boolean {
        return this.context.energy.canUseEX();
    }

    onEnter(): void {
        this.context.energy.useEX();
        EventBus.instance.emit(GameEvents.EX_USED);
        super.onEnter();
    }
}

/** 超必杀（消耗100能量） */
export class AttackSuperState extends AttackState {
    private _flashTriggered: boolean = false;

    constructor() {
        super(StateId.ATTACK_SUPER, ATTACK_DATA.super_attack, null, null);
    }

    canEnter(): boolean {
        return this.context.energy.canUseSuper();
    }

    onEnter(): void {
        this.context.energy.useSuper();
        this._flashTriggered = false;
        EventBus.instance.emit(GameEvents.SUPER_USED);
        super.onEnter();
    }

    logicUpdate(dt: number): void {
        // 超必杀释放瞬间的时间暂停效果（0.15s，时间缩放0.05）
        // 由外部 FightManager 通过事件处理
        if (!this._flashTriggered && this.elapsed >= 0.05) {
            this._flashTriggered = true;
            // 触发全屏闪白和时间暂停事件
            EventBus.instance.emit(GameEvents.HITSTOP_START, 9); // ~0.15s at 60fps
        }

        super.logicUpdate(dt);
    }
}
