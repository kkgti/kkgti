/**
 * HitStop.ts - 顿帧系统
 * 命中时冻结游戏逻辑若干帧，增强打击感
 * 顿帧期间逻辑帧跳过，渲染帧继续（保持冻结姿势可见）
 */

export class HitStop {
    private _remainingFrames: number = 0;
    private _active: boolean = false;

    /** 是否正在顿帧 */
    get active(): boolean {
        return this._active;
    }

    get remainingFrames(): number {
        return this._remainingFrames;
    }

    /**
     * 触发顿帧
     * @param frames 冻结帧数（60fps 基准）
     */
    trigger(frames: number): void {
        // 取更长的那个（不叠加，取最大值）
        if (frames > this._remainingFrames) {
            this._remainingFrames = frames;
        }
        this._active = true;
    }

    /**
     * 每逻辑帧调用，返回 true 表示当前帧应跳过逻辑更新
     */
    update(): boolean {
        if (!this._active) return false;

        this._remainingFrames--;
        if (this._remainingFrames <= 0) {
            this._active = false;
            this._remainingFrames = 0;
            return false;
        }
        return true; // 跳过本帧逻辑
    }

    reset(): void {
        this._active = false;
        this._remainingFrames = 0;
    }
}
