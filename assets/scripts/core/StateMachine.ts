/**
 * StateMachine.ts - 通用有限状态机
 * 格斗游戏角色的所有行为由互斥状态驱动
 */

import { State } from './State';

export class StateMachine<T> {
    private states: Map<string, State<T>> = new Map();
    private _currentState: State<T> | null = null;
    private _previousStateId: string = '';
    private context: T;

    constructor(context: T) {
        this.context = context;
    }

    /** 注册一个状态 */
    addState(state: State<T>): void {
        state.context = this.context;
        state.stateMachine = this;
        this.states.set(state.stateId, state);
    }

    /** 切换到指定状态 */
    changeState(stateId: string): boolean {
        const newState = this.states.get(stateId);
        if (!newState) {
            console.warn(`[StateMachine] State not found: ${stateId}`);
            return false;
        }

        // 转换守卫检查
        if (this._currentState && !this._currentState.canExit()) {
            return false;
        }
        if (!newState.canEnter()) {
            return false;
        }

        this._doTransition(newState);
        return true;
    }

    /** 强制切换状态，忽略 canExit/canEnter 守卫（用于回合重置等） */
    forceChangeState(stateId: string): void {
        const newState = this.states.get(stateId);
        if (!newState) {
            console.warn(`[StateMachine] State not found: ${stateId}`);
            return;
        }
        this._doTransition(newState);
    }

    private _doTransition(newState: State<T>): void {
        if (this._currentState) {
            this._previousStateId = this._currentState.stateId;
            this._currentState.onExit();
        }
        this._currentState = newState;
        this._currentState.onEnter();
    }

    /** 固定逻辑帧更新 */
    logicUpdate(dt: number): void {
        if (this._currentState) {
            this._currentState.logicUpdate(dt);
        }
    }

    /** 渲染帧更新 */
    renderUpdate(alpha: number): void {
        if (this._currentState) {
            this._currentState.renderUpdate(alpha);
        }
    }

    /** 当前状态 */
    get currentState(): State<T> | null {
        return this._currentState;
    }

    /** 当前状态 ID */
    get currentStateId(): string {
        return this._currentState ? this._currentState.stateId : '';
    }

    /** 上一个状态 ID */
    get previousStateId(): string {
        return this._previousStateId;
    }

    /** 检查是否处于指定状态 */
    isInState(stateId: string): boolean {
        return this.currentStateId === stateId;
    }

    /** 获取已注册的状态 */
    getState(stateId: string): State<T> | undefined {
        return this.states.get(stateId);
    }
}
