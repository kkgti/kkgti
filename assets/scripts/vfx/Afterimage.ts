/**
 * Afterimage.ts - 残影/鬼影效果
 * 用于冲刺、翻滚、空中脱出时的残影拖尾
 */

export interface GhostFrame {
    x: number;
    y: number;
    scaleX: number;     // 面朝方向（1或-1）
    alpha: number;
    life: number;
    maxLife: number;
    animFrame: string;  // 当前动画帧标识（供渲染层使用）
}

const MAX_GHOSTS = 5;
const DEFAULT_FADE_DURATION = 0.15; // 秒

export class Afterimage {
    private ghosts: GhostFrame[] = [];
    private _active: boolean = false;
    private _interval: number = 0.04;  // 秒
    private _timer: number = 0;

    get active(): boolean { return this._active; }

    /**
     * 开始产生残影
     * @param interval 每隔多少秒创建一帧残影（默认0.04s）
     */
    startTrail(interval: number = 0.04): void {
        this._active = true;
        this._interval = interval;
        this._timer = 0;
    }

    /** 停止产生新残影（已有的继续淡出） */
    stopTrail(): void {
        this._active = false;
    }

    /**
     * 每帧更新
     * @param dt 时间步长
     * @param x 当前角色X
     * @param y 当前角色Y
     * @param scaleX 面朝方向
     * @param animFrame 当前动画帧标识
     */
    update(dt: number, x: number, y: number, scaleX: number, animFrame: string): void {
        // 创建新残影
        if (this._active) {
            this._timer += dt;
            if (this._timer >= this._interval) {
                this._timer -= this._interval;

                // 控制最大数量
                if (this.ghosts.length >= MAX_GHOSTS) {
                    this.ghosts.shift();
                }

                this.ghosts.push({
                    x,
                    y,
                    scaleX,
                    alpha: 0.5,
                    life: DEFAULT_FADE_DURATION,
                    maxLife: DEFAULT_FADE_DURATION,
                    animFrame,
                });
            }
        }

        // 更新已有残影
        for (let i = this.ghosts.length - 1; i >= 0; i--) {
            const g = this.ghosts[i];
            g.life -= dt;
            g.alpha = Math.max(0, 0.5 * (g.life / g.maxLife));

            if (g.life <= 0) {
                this.ghosts.splice(i, 1);
            }
        }
    }

    /** 获取所有活跃残影（供渲染层读取） */
    getGhosts(): ReadonlyArray<GhostFrame> {
        return this.ghosts;
    }

    clear(): void {
        this.ghosts.length = 0;
        this._active = false;
    }
}
