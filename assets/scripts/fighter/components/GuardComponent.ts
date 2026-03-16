/**
 * GuardComponent.ts - 架势槽管理
 * 架势槽归零触发架势崩溃（1.0s硬直），恢复后架势回到30
 */

export class GuardComponent {
    private _maxGuard: number;
    private _currentGuard: number;
    private _recoveryRate: number;     // 12/秒
    private _recoveryDelay: number;    // 1.5秒延迟
    private _breakStun: number;        // 崩溃硬直时间

    private _isBlocking: boolean = false;
    private _isBroken: boolean = false;
    private _timeSinceLastDamage: number = 0;
    private _breakTimer: number = 0;
    private _breakRecoveryValue: number; // 崩溃后恢复到的值

    onGuardBreak: (() => void) | null = null;

    constructor(
        maxGuard: number = 100,
        recoveryRate: number = 12,
        recoveryDelay: number = 1.5,
        breakStun: number = 1.0,
        breakRecovery: number = 30,
    ) {
        this._maxGuard = maxGuard;
        this._currentGuard = maxGuard;
        this._recoveryRate = recoveryRate;
        this._recoveryDelay = recoveryDelay;
        this._breakStun = breakStun;
        this._breakRecoveryValue = breakRecovery;
    }

    get currentGuard(): number { return this._currentGuard; }
    get maxGuard(): number { return this._maxGuard; }
    get isBroken(): boolean { return this._isBroken; }
    get isBlocking(): boolean { return this._isBlocking; }

    getGuardPercent(): number {
        return this._currentGuard / this._maxGuard;
    }

    /** 受到架势伤害 */
    takeGuardDamage(amount: number): void {
        this._currentGuard = Math.max(0, this._currentGuard - amount);
        this._timeSinceLastDamage = 0;

        if (this._currentGuard <= 0 && !this._isBroken) {
            this._isBroken = true;
            this._breakTimer = this._breakStun;
            if (this.onGuardBreak) this.onGuardBreak();
        }
    }

    startBlocking(): void {
        this._isBlocking = true;
    }

    stopBlocking(): void {
        this._isBlocking = false;
    }

    /** 逻辑帧更新 */
    update(dt: number): void {
        // 崩溃恢复计时
        if (this._isBroken) {
            this._breakTimer -= dt;
            if (this._breakTimer <= 0) {
                this._isBroken = false;
                this._currentGuard = this._breakRecoveryValue;
            }
            return;
        }

        // 防御中不恢复
        if (this._isBlocking) return;

        // 延迟恢复
        this._timeSinceLastDamage += dt;
        if (this._timeSinceLastDamage >= this._recoveryDelay) {
            this._currentGuard = Math.min(
                this._maxGuard,
                this._currentGuard + this._recoveryRate * dt,
            );
        }
    }

    reset(): void {
        this._currentGuard = this._maxGuard;
        this._isBroken = false;
        this._isBlocking = false;
        this._timeSinceLastDamage = 0;
        this._breakTimer = 0;
    }
}
