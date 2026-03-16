/**
 * GameLoop.ts - 主游戏循环
 *
 * 核心设计：逻辑帧(60fps固定) 与 渲染帧(跟随实际帧率) 分离
 * 格斗游戏必须在固定时间步长下执行所有逻辑，确保帧数据和判定的确定性
 */

const LOGIC_FPS = 60;
const LOGIC_DT = 1 / LOGIC_FPS;    // 16.67ms
const MAX_SKIP_FRAMES = 3;          // 最多跳过3帧（50ms），超出则降速
const MAX_ACCUMULATOR = LOGIC_DT * (MAX_SKIP_FRAMES + 1);

export type LogicUpdateFn = (dt: number) => void;
export type RenderUpdateFn = (alpha: number) => void;

export class GameLoop {
    private accumulator: number = 0;
    private _paused: boolean = false;
    private _logicFrame: number = 0;
    private _timeScale: number = 1.0;

    /** 逻辑更新回调列表 */
    private logicCallbacks: LogicUpdateFn[] = [];
    /** 渲染更新回调列表 */
    private renderCallbacks: RenderUpdateFn[] = [];

    /** 当前逻辑帧编号（用于帧精确系统如顿帧） */
    get logicFrame(): number {
        return this._logicFrame;
    }

    /** 是否暂停 */
    get paused(): boolean {
        return this._paused;
    }

    /** 时间缩放（用于慢动作效果，如 KO 定格） */
    get timeScale(): number {
        return this._timeScale;
    }

    set timeScale(value: number) {
        this._timeScale = Math.max(0, value);
    }

    /** 注册逻辑更新回调 */
    addLogicUpdate(fn: LogicUpdateFn): void {
        this.logicCallbacks.push(fn);
    }

    /** 注册渲染更新回调 */
    addRenderUpdate(fn: RenderUpdateFn): void {
        this.renderCallbacks.push(fn);
    }

    /** 移除逻辑更新回调 */
    removeLogicUpdate(fn: LogicUpdateFn): void {
        const idx = this.logicCallbacks.indexOf(fn);
        if (idx >= 0) this.logicCallbacks.splice(idx, 1);
    }

    /** 移除渲染更新回调 */
    removeRenderUpdate(fn: RenderUpdateFn): void {
        const idx = this.renderCallbacks.indexOf(fn);
        if (idx >= 0) this.renderCallbacks.splice(idx, 1);
    }

    /** 暂停（回合间/暂停菜单） */
    pause(): void {
        this._paused = true;
    }

    /** 恢复 */
    resume(): void {
        this._paused = false;
        this.accumulator = 0; // 清空累积，避免恢复后补帧
    }

    /** 重置 */
    reset(): void {
        this.accumulator = 0;
        this._logicFrame = 0;
        this._paused = false;
        this._timeScale = 1.0;
    }

    /**
     * 每帧由 Cocos 的 update(dt) 调用
     * @param renderDt 实际渲染帧间隔（秒）
     */
    update(renderDt: number): void {
        if (this._paused) {
            // 暂停时仍然执行渲染（保持画面，如暂停菜单动画）
            for (const fn of this.renderCallbacks) {
                fn(0);
            }
            return;
        }

        // 应用时间缩放
        const scaledDt = renderDt * this._timeScale;

        // 累加时间，钳制最大值防止死亡螺旋
        this.accumulator += scaledDt;
        if (this.accumulator > MAX_ACCUMULATOR) {
            this.accumulator = MAX_ACCUMULATOR;
        }

        // 固定步长消耗累积时间 — 逻辑帧始终 60fps
        while (this.accumulator >= LOGIC_DT) {
            for (const fn of this.logicCallbacks) {
                fn(LOGIC_DT);
            }
            this._logicFrame++;
            this.accumulator -= LOGIC_DT;
        }

        // 渲染帧：插值因子用于平滑显示
        const alpha = this.accumulator / LOGIC_DT;
        for (const fn of this.renderCallbacks) {
            fn(alpha);
        }
    }
}

/** 逻辑帧常量，供其他模块引用 */
export { LOGIC_FPS, LOGIC_DT };
