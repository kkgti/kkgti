/**
 * DouyinVibrate.ts - 震动反馈封装
 * 通过 tt.vibrateShort / tt.vibrateLong 增强打击手感
 */

declare const tt: any;

export type VibrateType = 'light' | 'medium' | 'heavy' | 'long';

export class DouyinVibrate {
    private _enabled: boolean = true;

    get enabled(): boolean { return this._enabled; }

    setEnabled(enabled: boolean): void {
        this._enabled = enabled;
    }

    /** 触发震动 */
    vibrate(type: VibrateType): void {
        if (!this._enabled) return;

        try {
            if (type === 'long') {
                tt.vibrateLong();
            } else {
                tt.vibrateShort({ type });
            }
        } catch (e) {
            // 非抖音环境或不支持震动
        }
    }

    /** 轻击命中 */
    onLightHit(): void { this.vibrate('light'); }
    /** 重击命中 */
    onHeavyHit(): void { this.vibrate('medium'); }
    /** 超必杀命中 */
    onSuperHit(): void { this.vibrate('long'); }
    /** 架势崩溃 */
    onGuardBreak(): void { this.vibrate('heavy'); }
}
