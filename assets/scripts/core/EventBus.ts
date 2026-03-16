/**
 * EventBus.ts - 全局事件总线
 * 解耦各模块间通信（格斗系统/UI/音效/VFX等）
 */

/** 游戏事件常量 */
export const GameEvents = {
    // 回合
    ROUND_START: 'round_start',
    ROUND_END: 'round_end',
    FIGHT_START: 'fight_start',
    FIGHT_END: 'fight_end',
    COUNTDOWN_TICK: 'countdown_tick',
    ROUND_TRANSITION: 'round_transition',

    // 战斗
    HIT: 'hit',                     // 命中
    BLOCK: 'block',                 // 防御成功
    GUARD_BREAK: 'guard_break',     // 架势崩溃
    GUARD_CANCEL: 'guard_cancel',   // 防御取消
    THROW_HIT: 'throw_hit',        // 投技命中
    THROW_TECH: 'throw_tech',      // 投技挣脱
    COMBO_UPDATE: 'combo_update',   // 连击更新
    COMBO_END: 'combo_end',         // 连击结束
    KO: 'ko',                       // 击倒
    TRADE: 'trade',                 // 互撞

    // 能量
    ENERGY_CHANGE: 'energy_change',
    EX_USED: 'ex_used',
    SUPER_USED: 'super_used',

    // HP
    HP_CHANGE: 'hp_change',
    HP_LOW: 'hp_low',              // HP < 30%

    // 状态
    STATE_CHANGE: 'state_change',
    KNOCKDOWN: 'knockdown',
    LAUNCHED: 'launched',
    WAKEUP: 'wakeup',

    // 系统
    PAUSE: 'pause',
    RESUME: 'resume',
    HITSTOP_START: 'hitstop_start',
    HITSTOP_END: 'hitstop_end',
    SCREEN_SHAKE: 'screen_shake',

    // 音效/震动
    PLAY_SFX: 'play_sfx',
    VIBRATE: 'vibrate',

    // 经济/进度
    COIN_CHANGE: 'coin_change',
    ACHIEVEMENT_COMPLETE: 'achievement_complete',
    DAILY_TASK_COMPLETE: 'daily_task_complete',

    // 教学
    TUTORIAL_STEP_START: 'tutorial_step_start',
    TUTORIAL_STEP_COMPLETE: 'tutorial_step_complete',
    TUTORIAL_ALL_COMPLETE: 'tutorial_all_complete',
} as const;

interface Listener {
    callback: Function;
    context: any;
    once: boolean;
}

export class EventBus {
    private static _instance: EventBus;
    private listeners: Map<string, Listener[]> = new Map();

    private constructor() {}

    static get instance(): EventBus {
        if (!EventBus._instance) {
            EventBus._instance = new EventBus();
        }
        return EventBus._instance;
    }

    /** 注册事件监听 */
    on(event: string, callback: Function, context?: any): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event)!.push({ callback, context: context || null, once: false });
    }

    /** 注册一次性事件监听 */
    once(event: string, callback: Function, context?: any): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event)!.push({ callback, context: context || null, once: true });
    }

    /** 移除事件监听 */
    off(event: string, callback: Function, context?: any): void {
        const list = this.listeners.get(event);
        if (!list) return;

        for (let i = list.length - 1; i >= 0; i--) {
            const listener = list[i];
            if (listener.callback === callback && (!context || listener.context === context)) {
                list.splice(i, 1);
            }
        }

        if (list.length === 0) {
            this.listeners.delete(event);
        }
    }

    /** 触发事件 */
    emit(event: string, ...args: any[]): void {
        const list = this.listeners.get(event);
        if (!list) return;

        // 拷贝一份避免回调中修改列表
        const snapshot = list.slice();
        for (const listener of snapshot) {
            listener.callback.apply(listener.context, args);
            if (listener.once) {
                this.off(event, listener.callback, listener.context);
            }
        }
    }

    /** 清除所有监听 */
    clear(): void {
        this.listeners.clear();
    }

    /** 清除指定事件的所有监听 */
    clearEvent(event: string): void {
        this.listeners.delete(event);
    }
}
