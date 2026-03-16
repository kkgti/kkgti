/**
 * EnergyComponent.ts - 能量管理
 * 双格能量条(50/100)，被击获得更多能量（翻盘机制）
 */

export class EnergyComponent {
    private _maxEnergy: number;
    private _currentEnergy: number = 0;

    /** 能量变化回调 */
    onChange: ((current: number, max: number) => void) | null = null;

    constructor(maxEnergy: number = 100) {
        this._maxEnergy = maxEnergy;
    }

    get currentEnergy(): number { return this._currentEnergy; }
    get maxEnergy(): number { return this._maxEnergy; }

    getEnergyPercent(): number {
        return this._currentEnergy / this._maxEnergy;
    }

    /** 已填满的格数（0/1/2），用于 HUD 显示 */
    getFilledBars(): number {
        if (this._currentEnergy >= 100) return 2;
        if (this._currentEnergy >= 50) return 1;
        return 0;
    }

    /** 增加能量 */
    addEnergy(amount: number): void {
        this._currentEnergy = Math.min(this._maxEnergy, this._currentEnergy + amount);
        if (this.onChange) this.onChange(this._currentEnergy, this._maxEnergy);
    }

    /** 能否使用 EX 技（50能量） */
    canUseEX(): boolean {
        return this._currentEnergy >= 50;
    }

    /** 能否使用超必杀（100能量） */
    canUseSuper(): boolean {
        return this._currentEnergy >= 100;
    }

    /** 消耗 EX（50） */
    useEX(): boolean {
        if (!this.canUseEX()) return false;
        this._currentEnergy -= 50;
        if (this.onChange) this.onChange(this._currentEnergy, this._maxEnergy);
        return true;
    }

    /** 消耗超必杀（100） */
    useSuper(): boolean {
        if (!this.canUseSuper()) return false;
        this._currentEnergy -= 100;
        if (this.onChange) this.onChange(this._currentEnergy, this._maxEnergy);
        return true;
    }

    /** 消耗防御取消（50，同 EX） */
    useGuardCancel(): boolean {
        return this.useEX();
    }

    reset(): void {
        this._currentEnergy = 0;
        if (this.onChange) this.onChange(0, this._maxEnergy);
    }
}
