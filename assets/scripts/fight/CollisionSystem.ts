/**
 * CollisionSystem.ts - 中央碰撞解算系统
 * 每逻辑帧运行一次，处理所有碰撞检测与命中结算:
 *   1. HitBox vs HurtBox（攻击命中 / 防御判定）
 *   2. 投技优先级解算
 *   3. 互撞（同帧双方命中）
 *   4. PushBox 推挤碰撞
 *   5. 场地边界钳制
 */

import { Fighter } from '../fighter/Fighter';
import { IFighter, StateId } from '../fighter/states/FighterStateTypes';
import { AttackConfig, ATTACK_DATA, THROW_RANGE } from '../data/AttackConfig';
import { AttackState, AttackPhase } from '../fighter/states/AttackState';
import { HurtState } from '../fighter/states/HurtState';
import { BlockState } from '../fighter/states/BlockState';
import { LaunchedState } from '../fighter/states/LaunchedState';
import { ThrowState } from '../fighter/states/ThrowState';
import { PushBoxManager } from '../fighter/components/PushBoxManager';
import { StageManager } from './StageManager';
import { FightManager } from './FightManager';
import { HitStop } from '../vfx/HitStop';
import { ScreenShake } from '../vfx/ScreenShake';
import { EventBus, GameEvents } from '../core/EventBus';

// ---- 内部类型 ----

/** 单帧中一个角色的攻击检测结果 */
interface StrikeDetection {
    attacker: Fighter;
    defender: Fighter;
    attackConfig: AttackConfig;
}

/** 投技检测结果 */
interface ThrowDetection {
    thrower: Fighter;
    target: Fighter;
}

// ---- 常量 ----

/** 防御命中的轻顿帧帧数 */
const BLOCK_HITSTOP_FRAMES = 4;
/** 防御命中的震屏强度 */
const BLOCK_SHAKE_INTENSITY = 0.8;
/** 防御命中的震屏时长 */
const BLOCK_SHAKE_DURATION = 0.1;
/** 攻击命中时攻方获得的能量 */
const ENERGY_ON_HIT = 6;

/**
 * 碰撞系统 — 纯逻辑，无任何渲染调用。
 * 由外部每逻辑帧调用 update()。
 */
export class CollisionSystem {
    private _p1: Fighter;
    private _p2: Fighter;
    private _stage: StageManager;
    private _fightManager: FightManager;
    private _hitStop: HitStop;
    private _screenShake: ScreenShake;

    /**
     * 同一次攻击 (stateId) 对同一对手只命中一次。
     * key = `${attackerIndex}_${stateId}`，命中后加入 Set，
     * 攻击者切换状态时由 _clearHitRecord 清理。
     */
    private _hitRecords: Set<string> = new Set();

    /** 上一帧各角色的 stateId，用于检测状态切换以清理命中记录 */
    private _prevStateP1: string = '';
    private _prevStateP2: string = '';

    constructor(
        p1: Fighter,
        p2: Fighter,
        stage: StageManager,
        fightManager: FightManager,
        hitStop: HitStop,
        screenShake: ScreenShake,
    ) {
        this._p1 = p1;
        this._p2 = p2;
        this._stage = stage;
        this._fightManager = fightManager;
        this._hitStop = hitStop;
        this._screenShake = screenShake;
    }

    // ================================================================
    //  公共 API
    // ================================================================

    /** 每逻辑帧调用（在 Fighter.logicUpdate 之后） */
    update(): void {
        // 只在回合激活时执行碰撞逻辑
        if (!this._fightManager.isActive()) return;

        // 维护命中记录：状态切换时清除旧记录
        this._refreshHitRecords();

        // 1. 投技优先级解算（必须在普通攻击之前，因为投技有特殊优先级规则）
        const throwResolved = this._resolveThrows();

        // 2. 攻击 HitBox vs HurtBox（如果投技已解算则跳过相关角色）
        if (!throwResolved) {
            this._resolveStrikes();
        }

        // 3. PushBox 推挤碰撞
        this._resolvePushBoxes();

        // 4. 场地边界钳制
        this._clampPositions();
    }

    /** 回合重置时清除所有命中记录 */
    reset(): void {
        this._hitRecords.clear();
        this._prevStateP1 = '';
        this._prevStateP2 = '';
    }

    // ================================================================
    //  命中记录管理
    // ================================================================

    private _makeHitKey(attackerIndex: number, stateId: string): string {
        return `${attackerIndex}_${stateId}`;
    }

    /** 检查并清理因状态切换而过期的命中记录 */
    private _refreshHitRecords(): void {
        const curP1 = this._p1.stateMachine.currentStateId;
        const curP2 = this._p2.stateMachine.currentStateId;

        if (curP1 !== this._prevStateP1) {
            this._clearHitRecordsFor(1);
            this._prevStateP1 = curP1;
        }
        if (curP2 !== this._prevStateP2) {
            this._clearHitRecordsFor(2);
            this._prevStateP2 = curP2;
        }
    }

    private _clearHitRecordsFor(attackerIndex: number): void {
        const prefix = `${attackerIndex}_`;
        for (const key of this._hitRecords) {
            if (key.startsWith(prefix)) {
                this._hitRecords.delete(key);
            }
        }
    }

    // ================================================================
    //  攻击 (Strike) 检测与结算
    // ================================================================

    private _resolveStrikes(): void {
        const hitP1onP2 = this._detectStrike(this._p1, this._p2, 1);
        const hitP2onP1 = this._detectStrike(this._p2, this._p1, 2);

        // ---- 互撞 (Trade) ----
        if (hitP1onP2 && hitP2onP1) {
            this._resolveStrikeHit(hitP1onP2);
            this._resolveStrikeHit(hitP2onP1);
            EventBus.instance.emit(GameEvents.TRADE);
            return;
        }

        // ---- 单方命中 ----
        if (hitP1onP2) {
            this._resolveStrikeHit(hitP1onP2);
        }
        if (hitP2onP1) {
            this._resolveStrikeHit(hitP2onP1);
        }
    }

    /**
     * 检测 attacker 的 hitbox 是否命中 defender 的 hurtbox。
     * 返回 null 表示未命中（包括跳过条件）。
     */
    private _detectStrike(
        attacker: Fighter,
        defender: Fighter,
        attackerIndex: number,
    ): StrikeDetection | null {
        // 无激活 hitbox → 跳过
        if (attacker.hitBoxManager.getActiveHitBoxes().size === 0) return null;

        // 防御方无敌 → 跳过
        if (defender.isInvincible) return null;

        // 同一次攻击已命中过 → 跳过（防止单次攻击多帧重复判定）
        const hitKey = this._makeHitKey(attackerIndex, attacker.stateMachine.currentStateId);
        if (this._hitRecords.has(hitKey)) return null;

        // AABB 碰撞检测
        const hitResult = attacker.hitBoxManager.checkHit(defender.hitBoxManager.getHurtBoxes());
        if (!hitResult || !hitResult.hit) return null;

        // 获取攻击配置
        const attackConfig = this._getAttackConfig(attacker);
        if (!attackConfig) return null;

        // 记录命中，防止本次攻击再次判定
        this._hitRecords.add(hitKey);

        return { attacker, defender, attackConfig };
    }

    /** 结算一次命中 */
    private _resolveStrikeHit(detection: StrikeDetection): void {
        const { attacker, defender, attackConfig } = detection;

        // ---- 判断防守方是否在防御状态 ----
        const isBlocking = defender.stateMachine.isInState(StateId.BLOCK);

        if (isBlocking) {
            this._resolveBlock(attacker, defender, attackConfig);
        } else {
            this._resolveHit(attacker, defender, attackConfig);
        }
    }

    /** 命中结算（对方未防御） */
    private _resolveHit(attacker: Fighter, defender: Fighter, attackConfig: AttackConfig): void {
        // 反击伤害加成
        const counterMultiplier = attacker.isCounterHit
            ? attacker.config.counterDamageMultiplier
            : 1.0;
        const baseDamage = Math.round(attackConfig.damage * counterMultiplier);

        // 连招缩放：由 HealthComponent 处理
        const comboCount = attacker.combo.currentCombo + 1; // registerHit 还没调用，先+1
        const actualDamage = defender.health.takeDamage(
            baseDamage,
            comboCount,
            attacker.config.comboScalingRate,
            attacker.config.comboScalingMin,
        );

        // 注册命中到连招追踪器（仅追踪连击数和最佳连击，不重复计算缩放伤害）
        attacker.combo.registerHit(actualDamage);

        // 攻方获得能量
        attacker.energy.addEnergy(ENERGY_ON_HIT);

        // 通知攻击状态（HCC 命中确认）
        const currentState = attacker.stateMachine.currentState;
        if (currentState instanceof AttackState) {
            currentState.onHitConfirmed();
        }

        // 顿帧
        this._hitStop.trigger(attackConfig.hitstopFrames);

        // 震屏
        this._screenShake.shake(attackConfig.shakeIntensity, attackConfig.shakeDuration);

        // 角落击退解算
        const knockback = this._stage.resolveCornerKnockback(
            attacker.position.x,
            defender.position.x,
            attackConfig.knockbackForce,
            defender.pushBox.halfWidth,
            false,
        );
        attacker.position.x += knockback.attackerDisplace;
        // defender 的击退由 HurtState / LaunchedState 内部通过 velocity 处理，
        // 但角落情况下需要额外调整
        if (this._stage.isInCorner(defender.position.x, defender.pushBox.halfWidth)) {
            defender.position.x += knockback.defenderDisplace;
        }

        // ---- 转换防守方状态 ----
        if (attackConfig.launches) {
            // 浮空攻击 → LaunchedState
            const launchedState = defender.stateMachine.getState(StateId.LAUNCHED) as LaunchedState | undefined;
            if (launchedState) {
                // 如果已经在浮空中，增加追击计数
                if (defender.stateMachine.isInState(StateId.LAUNCHED)) {
                    launchedState.addJuggle();
                }
            }
            defender.velocity.y = -attackConfig.launchForce;
            defender.stateMachine.changeState(StateId.LAUNCHED);
        } else {
            // 普通受击 → HurtState
            const hurtState = defender.stateMachine.getState(StateId.HURT) as HurtState | undefined;
            if (hurtState) {
                hurtState.setAttackData(attackConfig);
            }
            defender.stateMachine.changeState(StateId.HURT);
        }

        // 发射 HIT 事件
        EventBus.instance.emit(GameEvents.HIT, {
            attacker,
            defender,
            damage: actualDamage,
            attackConfig,
            isCounterHit: attacker.isCounterHit,
            comboCount: attacker.combo.currentCombo,
        });

        // KO 检查
        if (defender.health.isDead()) {
            const loser = defender === this._p1 ? 'p1' : 'p2';
            this._fightManager.notifyKO(loser);
        }
    }

    /** 防御结算 */
    private _resolveBlock(attacker: Fighter, defender: Fighter, attackConfig: AttackConfig): void {
        // 取得 BlockState 实例并调用 onBlocked
        const blockState = defender.stateMachine.currentState;
        if (blockState instanceof BlockState) {
            blockState.onBlocked(attackConfig);
        }

        // 通知攻击状态（命中确认标记，虽然是防御但仍算"触碰"）
        const currentState = attacker.stateMachine.currentState;
        if (currentState instanceof AttackState) {
            currentState.onHitConfirmed();
        }

        // 轻顿帧
        this._hitStop.trigger(BLOCK_HITSTOP_FRAMES);

        // 轻震屏
        this._screenShake.shake(BLOCK_SHAKE_INTENSITY, BLOCK_SHAKE_DURATION);

        // 防御击退（较小）
        const knockback = this._stage.resolveCornerKnockback(
            attacker.position.x,
            defender.position.x,
            attackConfig.knockbackForce * 0.3, // 防御时击退力减少到30%
            defender.pushBox.halfWidth,
            false,
        );
        defender.position.x += knockback.defenderDisplace;
        attacker.position.x += knockback.attackerDisplace;

        // 发射 BLOCK 事件
        EventBus.instance.emit(GameEvents.BLOCK, {
            attacker,
            defender,
            attackConfig,
        });
    }

    // ================================================================
    //  投技 (Throw) 检测与优先级解算
    // ================================================================

    /**
     * 解算投技优先级。
     * 返回 true 表示至少有一方投技被处理（此帧跳过普通攻击检测）。
     */
    private _resolveThrows(): boolean {
        const p1Throwing = this._isInThrowStartup(this._p1);
        const p2Throwing = this._isInThrowStartup(this._p2);

        if (!p1Throwing && !p2Throwing) return false;

        // ---- 双方同时投技 → 互相弹开 ----
        if (p1Throwing && p2Throwing) {
            // 检查双方是否都在投技范围内
            if (this._isInThrowRange(this._p1, this._p2)) {
                this._p1.stateMachine.changeState(StateId.THROW_TECH);
                this._p2.stateMachine.changeState(StateId.THROW_TECH);
                EventBus.instance.emit(GameEvents.THROW_TECH);
            }
            return true;
        }

        // ---- 单方投技 ----
        const thrower = p1Throwing ? this._p1 : this._p2;
        const target = p1Throwing ? this._p2 : this._p1;

        // 距离检查
        if (!this._isInThrowRange(thrower, target)) {
            return false; // 不在范围内，投技空招由 ThrowState 自己处理
        }

        // 检查投技是否到达 hitboxStart 时机
        if (!this._isThrowActive(thrower)) {
            return false; // 尚在前摇，暂不处理
        }

        // ---- 投技优先级规则 ----

        // 投技 vs 无敌 → 投技失败
        if (target.isInvincible) {
            return true; // 投技被消耗但无效果
        }

        // 投技 vs 对手处于攻击激活帧（有活跃 hitbox）→ 攻击赢
        if (this._hasActiveHitbox(target)) {
            return false; // 让普通攻击检测继续处理，投技失败
        }

        // 投技 vs 防御 → 投技赢（核心设计：投技破防）
        // 投技 vs 攻击前摇（无 hitbox）→ 投技赢
        // 投技 vs 受击/倒地/其他非无敌状态 → 投技赢
        this._resolveThrowHit(thrower, target);
        return true;
    }

    /** 执行投技命中结算 */
    private _resolveThrowHit(thrower: Fighter, target: Fighter): void {
        const throwConfig = ATTACK_DATA.throw_attack;

        // 伤害
        const comboCount = thrower.combo.currentCombo + 1;
        const actualDamage = target.health.takeDamage(
            throwConfig.damage,
            comboCount,
            thrower.config.comboScalingRate,
            thrower.config.comboScalingMin,
        );

        // 连招追踪
        thrower.combo.registerHit(throwConfig.damage);

        // 攻方获能
        thrower.energy.addEnergy(ENERGY_ON_HIT);

        // 角落投技击退（减半）
        const knockback = this._stage.resolveCornerKnockback(
            thrower.position.x,
            target.position.x,
            throwConfig.knockbackForce,
            target.pushBox.halfWidth,
            true, // isThrow
        );
        target.position.x += knockback.defenderDisplace;
        thrower.position.x += knockback.attackerDisplace;

        // 震屏
        this._screenShake.shake(throwConfig.shakeIntensity, throwConfig.shakeDuration);

        // 目标进入受击（投技造成倒地）
        const hurtState = target.stateMachine.getState(StateId.HURT) as HurtState | undefined;
        if (hurtState) {
            hurtState.setAttackData(throwConfig);
        }
        target.stateMachine.changeState(StateId.HURT);

        // 发射事件
        EventBus.instance.emit(GameEvents.THROW_HIT, {
            thrower,
            target,
            damage: actualDamage,
        });

        // KO 检查
        if (target.health.isDead()) {
            const loser = target === this._p1 ? 'p1' : 'p2';
            this._fightManager.notifyKO(loser);
        }
    }

    // ---- 投技辅助方法 ----

    /** 角色是否正在执行投技（处于 ThrowState） */
    private _isInThrowStartup(fighter: Fighter): boolean {
        return fighter.stateMachine.isInState(StateId.THROW);
    }

    /** 投技是否到达激活时机（elapsed >= hitboxStart） */
    private _isThrowActive(fighter: Fighter): boolean {
        const state = fighter.stateMachine.currentState;
        if (!state || state.stateId !== StateId.THROW) return false;
        return state.elapsed >= ATTACK_DATA.throw_attack.hitboxStart;
    }

    /** 两个角色是否在投技距离内 */
    private _isInThrowRange(a: Fighter, b: Fighter): boolean {
        return Math.abs(a.position.x - b.position.x) <= THROW_RANGE;
    }

    /** 角色是否有激活的 hitbox（处于攻击激活帧） */
    private _hasActiveHitbox(fighter: Fighter): boolean {
        return fighter.hitBoxManager.getActiveHitBoxes().size > 0;
    }

    // ================================================================
    //  PushBox 推挤碰撞
    // ================================================================

    private _resolvePushBoxes(): void {
        const pushA = this._p1.pushBox.pushBox;
        const pushB = this._p2.pushBox.pushBox;

        const p1InCorner = this._stage.isInCorner(this._p1.position.x, this._p1.pushBox.halfWidth);
        const p2InCorner = this._stage.isInCorner(this._p2.position.x, this._p2.pushBox.halfWidth);

        const result = PushBoxManager.resolvePushCollision(pushA, pushB, p1InCorner, p2InCorner);

        if (result.displaceA !== 0 || result.displaceB !== 0) {
            this._p1.position.x += result.displaceA;
            this._p2.position.x += result.displaceB;
        }
    }

    // ================================================================
    //  场地边界钳制
    // ================================================================

    private _clampPositions(): void {
        this._p1.position.x = this._stage.clampPosition(
            this._p1.position.x,
            this._p1.pushBox.halfWidth,
        );
        this._p2.position.x = this._stage.clampPosition(
            this._p2.position.x,
            this._p2.pushBox.halfWidth,
        );
    }

    // ================================================================
    //  工具方法
    // ================================================================

    /**
     * 根据攻击者当前状态获取对应的 AttackConfig。
     * 状态 ID 与 ATTACK_DATA 的 key 映射关系由此处统一维护。
     */
    private _getAttackConfig(attacker: Fighter): AttackConfig | null {
        const stateId = attacker.stateMachine.currentStateId;

        // 如果当前状态是 AttackState 子类，直接从其 attackData 获取
        const currentState = attacker.stateMachine.currentState;
        if (currentState instanceof AttackState) {
            // AttackState 子类把 attackData 存为 protected 属性，
            // 这里通过类型访问获取（attackData 在基类中定义）
            return (currentState as any).attackData as AttackConfig;
        }

        // 回退：通过 stateId 查找 ATTACK_DATA
        const stateToDataKey: Record<string, string> = {
            [StateId.ATTACK_LIGHT_1]: 'light_1',
            [StateId.ATTACK_LIGHT_2]: 'light_2',
            [StateId.ATTACK_LIGHT_3]: 'light_3',
            [StateId.ATTACK_HEAVY]: 'heavy',
            [StateId.ATTACK_EX]: 'ex_heavy',
            [StateId.ATTACK_SUPER]: 'super_attack',
            [StateId.JUMP_ATTACK_LIGHT]: 'jump_light',
            [StateId.JUMP_ATTACK_HEAVY]: 'jump_heavy',
            [StateId.THROW]: 'throw_attack',
        };

        const dataKey = stateToDataKey[stateId];
        if (dataKey && ATTACK_DATA[dataKey]) {
            return ATTACK_DATA[dataKey];
        }

        return null;
    }
}
