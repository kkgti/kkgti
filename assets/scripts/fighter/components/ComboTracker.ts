/**
 * ComboTracker.ts - 连击追踪与伤害缩放
 * 每次命中 +1，2.0s 无命中重置为 0
 * 缩放: 第1段100%, 第2段92%, ..., 第8段+: 20%(下限)
 */

export class ComboTracker {
    private _currentCombo: number = 0;
    private _comboTimer: number = 0;
    private _totalComboDamage: number = 0;
    private _bestCombo: number = 0;
    private _resetTime: number;
    private _scalingRate: number;
    private _scalingMin: number;

    /** 连击变化回调 (comboCount, totalDamage) */
    onComboUpdate: ((count: number, damage: number) => void) | null = null;
    /** 连击结束回调 (finalCount, totalDamage) */
    onComboEnd: ((count: number, damage: number) => void) | null = null;

    constructor(resetTime: number = 2.0, scalingRate: number = 0.08, scalingMin: number = 0.20) {
        this._resetTime = resetTime;
        this._scalingRate = scalingRate;
        this._scalingMin = scalingMin;
    }

    get currentCombo(): number { return this._currentCombo; }
    get totalComboDamage(): number { return this._totalComboDamage; }
    get bestCombo(): number { return this._bestCombo; }

    /** 获取当前缩放因子（下一次命中的缩放） */
    getScalingFactor(): number {
        return Math.max(this._scalingMin, 1.0 - this._currentCombo * this._scalingRate);
    }

    /**
     * 注册一次命中
     * @param actualDamage 实际造成的伤害（已经过缩放，由 HealthComponent 计算）
     */
    registerHit(actualDamage: number): void {
        this._currentCombo++;
        this._comboTimer = 0;
        this._totalComboDamage += actualDamage;

        if (this._currentCombo > this._bestCombo) {
            this._bestCombo = this._currentCombo;
        }

        if (this.onComboUpdate) {
            this.onComboUpdate(this._currentCombo, this._totalComboDamage);
        }
    }

    /** 逻辑帧更新 */
    update(dt: number): void {
        if (this._currentCombo > 0) {
            this._comboTimer += dt;
            if (this._comboTimer >= this._resetTime) {
                const endCount = this._currentCombo;
                const endDamage = this._totalComboDamage;
                this._currentCombo = 0;
                this._comboTimer = 0;
                this._totalComboDamage = 0;

                if (this.onComboEnd) {
                    this.onComboEnd(endCount, endDamage);
                }
            }
        }
    }

    /** 重置连击（保留 bestCombo） */
    reset(): void {
        this._currentCombo = 0;
        this._comboTimer = 0;
        this._totalComboDamage = 0;
    }

    /** 完全重置（含 bestCombo） */
    resetAll(): void {
        this.reset();
        this._bestCombo = 0;
    }
}
