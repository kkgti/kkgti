/**
 * State.ts - 状态基类
 * 格斗游戏状态机中每个状态的基类，提供生命周期钩子和帧计时
 */

export class State<T> {
    /** 状态持有者（Fighter 实例） */
    context!: T;
    /** 所属状态机引用 */
    stateMachine: any; // StateMachine<T>, 避免循环引用
    /** 状态唯一标识 */
    stateId: string;
    /** 在当前状态中经过的时间（秒） */
    elapsed: number = 0;
    /** 在当前状态中经过的逻辑帧数 */
    frameCount: number = 0;

    constructor(stateId: string) {
        this.stateId = stateId;
    }

    /** 进入状态时调用 */
    onEnter(): void {
        this.elapsed = 0;
        this.frameCount = 0;
    }

    /** 退出状态时调用 */
    onExit(): void {}

    /** 固定逻辑帧更新 (60fps) */
    logicUpdate(dt: number): void {
        this.elapsed += dt;
        this.frameCount++;
    }

    /** 渲染帧更新（跟随实际帧率） */
    renderUpdate(alpha: number): void {}

    /** 是否允许进入此状态（转换守卫） */
    canEnter(): boolean {
        return true;
    }

    /** 是否允许退出此状态 */
    canExit(): boolean {
        return true;
    }
}
