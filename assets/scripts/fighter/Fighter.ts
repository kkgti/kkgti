/**
 * Fighter.ts - 角色基类
 * 玩家和AI共用，通过不同的 Controller 驱动输入
 * 组合了所有组件（Health/Guard/Energy/Combo/HitBox/PushBox）和状态机
 */

import { StateMachine } from '../core/StateMachine';
import { HealthComponent } from './components/HealthComponent';
import { GuardComponent } from './components/GuardComponent';
import { EnergyComponent } from './components/EnergyComponent';
import { ComboTracker } from './components/ComboTracker';
import { HitBoxManager, BoxDef } from './components/HitBoxManager';
import { PushBoxManager } from './components/PushBoxManager';
import { InputBuffer } from '../utils/InputPriority';
import { FighterConfig, DEFAULT_FIGHTER_CONFIG } from '../data/FighterConfig';
import { IFighter, InputState, StateId } from './states/FighterStateTypes';

// 所有状态导入
import { IdleState } from './states/IdleState';
import { RunState } from './states/RunState';
import { JumpState } from './states/JumpState';
import { FallState } from './states/FallState';
import { AttackLight1State, AttackLight2State, AttackLight3State } from './states/AttackLightState';
import { AttackHeavyState, AttackEXState, AttackSuperState } from './states/AttackHeavyState';
import { JumpAttackLightState, JumpAttackHeavyState } from './states/JumpAttackState';
import { HurtState } from './states/HurtState';
import { BlockState } from './states/BlockState';
import { DeathState } from './states/DeathState';
import { ThrowState, ThrowTechState } from './states/ThrowState';
import { KnockdownState } from './states/KnockdownState';
import { LaunchedState } from './states/LaunchedState';
import { AirRecoveryState } from './states/AirRecoveryState';
import { DashForwardState, DashBackwardState } from './states/DashState';
import { GuardBreakState } from './states/GuardBreakState';
import { GuardCancelState } from './states/GuardCancelState';
import { LandingLagState } from './states/LandingLagState';

/** 输入提供器接口（玩家控制器 / AI 控制器 实现） */
export interface IInputProvider {
    getInput(fighter: IFighter): InputState;
}

/** 默认空输入 */
const EMPTY_INPUT: InputState = {
    moveX: 0, moveY: 0, jump: false,
    light: false, heavy: false, special: false, throw: false, dash: false,
};

export class Fighter implements IFighter {
    // ---- 物理 ----
    position = { x: 0, y: 0 };
    velocity = { x: 0, y: 0 };
    prevPosition = { x: 0, y: 0 };
    facingRight: boolean = true;
    isGrounded: boolean = true;

    // ---- 引用 ----
    opponent: IFighter | null = null;

    // ---- 组件 ----
    health: HealthComponent;
    guard: GuardComponent;
    energy: EnergyComponent;
    combo: ComboTracker;
    hitBoxManager: HitBoxManager;
    pushBox: PushBoxManager;
    inputBuffer: InputBuffer;

    // ---- 配置 ----
    config: FighterConfig;

    // ---- 状态机 ----
    stateMachine: StateMachine<IFighter>;

    // ---- 战斗标记 ----
    isInvincible: boolean = false;
    hitConfirmed: boolean = false;
    isCounterHit: boolean = false;
    lastHitTime: number = 0;
    airAttacksUsed: number = 0;

    // ---- 输入 ----
    private _inputProvider: IInputProvider | null = null;
    private _currentInput: InputState = { ...EMPTY_INPUT };

    // ---- 动画回调 ----
    onPlayAnimation: ((name: string) => void) | null = null;

    constructor(config: FighterConfig = DEFAULT_FIGHTER_CONFIG) {
        this.config = config;

        // 初始化组件
        this.health = new HealthComponent(config.maxHP);
        this.guard = new GuardComponent(config.maxGuard, config.guardRecoveryRate, config.guardRecoveryDelay, config.guardBreakStun, config.guardBreakRecovery);
        this.energy = new EnergyComponent(config.maxEnergy);
        this.combo = new ComboTracker(config.comboResetTime, config.comboScalingRate, config.comboScalingMin);
        this.hitBoxManager = new HitBoxManager();
        this.pushBox = new PushBoxManager();
        this.inputBuffer = new InputBuffer();

        // 设置默认受击框（全身）
        this.hitBoxManager.setHurtBoxDef('body', {
            offsetX: 0,
            offsetY: 20,
            width: 30,
            height: 70,
        });

        // 初始化状态机
        this.stateMachine = new StateMachine<IFighter>(this);
        this._registerStates();
    }

    /** 设置输入提供器 */
    setInputProvider(provider: IInputProvider): void {
        this._inputProvider = provider;
    }

    /** 获取当前输入（由状态调用） */
    getInput(): InputState {
        return this._currentInput;
    }

    /** 播放动画（由状态调用，具体实现由渲染层注入） */
    playAnimation(name: string): void {
        if (this.onPlayAnimation) this.onPlayAnimation(name);
    }

    /** 自动面朝对手（无对手时朝移动方向） */
    updateFacing(): void {
        if (this.opponent) {
            this.facingRight = this.opponent.position.x > this.position.x;
        } else {
            // 无对手时根据移动方向转身
            const input = this._currentInput;
            if (input.moveX > 0) this.facingRight = true;
            else if (input.moveX < 0) this.facingRight = false;
        }
    }

    /** 是否处于角落 */
    isInCorner(): boolean {
        // 由外部 StageManager 判断，这里提供接口
        return false; // 需要外部注入
    }

    /** 到对手的距离 */
    getDistanceToOpponent(): number {
        if (!this.opponent) return 9999;
        return Math.abs(this.position.x - this.opponent.position.x);
    }

    // ---- 逻辑帧更新 ----

    logicUpdate(dt: number): void {
        // 保存上一帧位置（渲染插值用）—— 必须在所有位置修改之前
        this.prevPosition.x = this.position.x;
        this.prevPosition.y = this.position.y;

        // 读取输入
        if (this._inputProvider) {
            this._currentInput = this._inputProvider.getInput(this);
        }

        // 更新状态机
        this.stateMachine.logicUpdate(dt);

        // 更新组件
        this.guard.update(dt);
        this.combo.update(dt);

        // 全局重力：任何状态下，在空中时都施加重力（防止浮空卡死）
        if (this.position.y < 0) {
            this.velocity.y += this.config.gravity * dt;
        }

        // 应用速度
        this.position.x += this.velocity.x * dt;
        this.position.y += this.velocity.y * dt;

        // 地面检测（简化：y坐标检测）
        if (this.position.y >= 0 && this.velocity.y > 0) {
            this.position.y = 0;
            this.velocity.y = 0;
            this.isGrounded = true;
        } else if (this.position.y < 0) {
            this.isGrounded = false;
        }

        // 更新碰撞框位置
        this.hitBoxManager.updatePosition(this.position.x, this.position.y, this.facingRight);
        this.pushBox.updatePosition(this.position.x, this.position.y);
    }

    /** 渲染帧更新 */
    renderUpdate(alpha: number): void {
        this.stateMachine.renderUpdate(alpha);
    }

    // ---- 回合重置 ----

    resetForRound(x: number, y: number, faceRight: boolean): void {
        this.position.x = x;
        this.position.y = y;
        this.prevPosition.x = x;
        this.prevPosition.y = y;
        this.velocity.x = 0;
        this.velocity.y = 0;
        this.facingRight = faceRight;
        this.isGrounded = true;
        this.isInvincible = false;
        this.hitConfirmed = false;
        this.isCounterHit = false;
        this.airAttacksUsed = 0;

        this.health.reset();
        this.guard.reset();
        // 能量不重置（跨回合保留）
        this.combo.reset();
        this.hitBoxManager.deactivateAllHitBoxes();
        this.inputBuffer.clear();

        // 强制回到 IDLE（绕过 canExit 守卫，如 DeathState）
        this.stateMachine.forceChangeState(StateId.IDLE);
    }

    /** 完全重置（新对局） */
    resetFull(x: number, y: number, faceRight: boolean): void {
        this.resetForRound(x, y, faceRight);
        this.energy.reset();
        this.combo.resetAll();
    }

    // ---- 私有 ----

    private _registerStates(): void {
        const sm = this.stateMachine;
        sm.addState(new IdleState());
        sm.addState(new RunState());
        sm.addState(new JumpState());
        sm.addState(new FallState());
        sm.addState(new AttackLight1State());
        sm.addState(new AttackLight2State());
        sm.addState(new AttackLight3State());
        sm.addState(new AttackHeavyState());
        sm.addState(new AttackEXState());
        sm.addState(new AttackSuperState());
        sm.addState(new JumpAttackLightState());
        sm.addState(new JumpAttackHeavyState());
        sm.addState(new HurtState());
        sm.addState(new BlockState());
        sm.addState(new DeathState());
        sm.addState(new ThrowState());
        sm.addState(new ThrowTechState());
        sm.addState(new KnockdownState());
        sm.addState(new LaunchedState());
        sm.addState(new AirRecoveryState());
        sm.addState(new DashForwardState());
        sm.addState(new DashBackwardState());
        sm.addState(new GuardBreakState());
        sm.addState(new GuardCancelState());
        sm.addState(new LandingLagState());

        // 初始状态
        sm.changeState(StateId.IDLE);
    }
}
