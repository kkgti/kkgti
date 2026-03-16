/**
 * ScreenShake.ts - 震屏效果
 * 命中时产生屏幕抖动，增强打击感
 */

import { randomRange } from '../utils/MathUtils';

export class ScreenShake {
    private _intensity: number = 0;
    private _duration: number = 0;
    private _timer: number = 0;
    private _offsetX: number = 0;
    private _offsetY: number = 0;

    /** 当前震屏偏移（应用到镜头/舞台节点） */
    get offsetX(): number { return this._offsetX; }
    get offsetY(): number { return this._offsetY; }
    get active(): boolean { return this._timer > 0; }

    /**
     * 触发震屏
     * @param intensity 强度（像素）
     * @param duration 持续时间（秒）
     */
    shake(intensity: number, duration: number): void {
        // 取更强的（不叠加）
        if (intensity > this._intensity || this._timer <= 0) {
            this._intensity = intensity;
            this._duration = duration;
            this._timer = duration;
        }
    }

    /** 每渲染帧更新 */
    update(dt: number): void {
        if (this._timer <= 0) {
            this._offsetX = 0;
            this._offsetY = 0;
            return;
        }

        this._timer -= dt;

        // 随时间衰减
        const progress = this._timer / this._duration;
        const currentIntensity = this._intensity * progress;

        this._offsetX = randomRange(-currentIntensity, currentIntensity);
        this._offsetY = randomRange(-currentIntensity, currentIntensity);

        if (this._timer <= 0) {
            this._timer = 0;
            this._offsetX = 0;
            this._offsetY = 0;
            this._intensity = 0;
        }
    }

    reset(): void {
        this._timer = 0;
        this._intensity = 0;
        this._offsetX = 0;
        this._offsetY = 0;
    }
}
