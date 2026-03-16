/**
 * HealthComponent.ts - 生命值管理
 * 处理伤害结算、连招缩放、削血、回血
 */

export class HealthComponent {
    private _maxHP: number;
    private _currentHP: number;
    /** 受伤回调 (damage, currentHP, maxHP) */
    onDamage: ((damage: number, current: number, max: number) => void) | null = null;
    /** 死亡回调 */
    onDeath: (() => void) | null = null;

    constructor(maxHP: number) {
        this._maxHP = maxHP;
        this._currentHP = maxHP;
    }

    get maxHP(): number { return this._maxHP; }
    get currentHP(): number { return this._currentHP; }

    /** HP 百分比 (0~1) */
    getHPPercent(): number {
        return this._currentHP / this._maxHP;
    }

    isDead(): boolean {
        return this._currentHP <= 0;
    }

    /**
     * 受到伤害（带连招缩放）
     * @param baseDamage 攻击基础伤害
     * @param comboCount 当前连击段数（从1开始）
     * @param scalingRate 每段递减率（默认0.08）
     * @param scalingMin 最低缩放比（默认0.20）
     * @returns 实际造成的伤害
     */
    takeDamage(baseDamage: number, comboCount: number, scalingRate: number = 0.08, scalingMin: number = 0.20): number {
        const scaling = Math.max(scalingMin, 1.0 - (comboCount - 1) * scalingRate);
        const actualDamage = Math.round(baseDamage * scaling);

        this._currentHP = Math.max(0, this._currentHP - actualDamage);

        if (this.onDamage) {
            this.onDamage(actualDamage, this._currentHP, this._maxHP);
        }

        if (this._currentHP <= 0 && this.onDeath) {
            this.onDeath();
        }

        return actualDamage;
    }

    /**
     * 削血伤害（穿防），不能致死（最低保留1HP）
     */
    takeBlockDamage(amount: number): number {
        const actualDamage = Math.min(amount, this._currentHP - 1);
        if (actualDamage <= 0) return 0;

        this._currentHP -= actualDamage;

        if (this.onDamage) {
            this.onDamage(actualDamage, this._currentHP, this._maxHP);
        }

        return actualDamage;
    }

    /** 回复固定值 */
    heal(amount: number): void {
        this._currentHP = Math.min(this._maxHP, this._currentHP + amount);
    }

    /** 回复最大 HP 的百分比 */
    healPercent(percent: number): void {
        this.heal(Math.round(this._maxHP * percent));
    }

    /** 重置为满血 */
    reset(): void {
        this._currentHP = this._maxHP;
    }
}
