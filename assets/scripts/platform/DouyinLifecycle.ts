/**
 * DouyinLifecycle.ts - 前后台切换 & 生命周期管理
 */

declare const tt: any;

export interface LifecycleCallbacks {
    onPause: () => void;          // 切后台 → 暂停
    onResume: () => void;         // 短时间切回 → 恢复
    onAbort: () => void;          // 长时间切回 → 放弃对局
    onMemoryWarning: (level: number) => void;
}

export class DouyinLifecycle {
    private _backgroundTimestamp: number = 0;
    private _callbacks: LifecycleCallbacks;
    private static readonly LONG_ABSENCE_MS = 5 * 60 * 1000; // 5分钟

    constructor(callbacks: LifecycleCallbacks) {
        this._callbacks = callbacks;
    }

    /** 注册抖音平台生命周期事件 */
    register(): void {
        try {
            tt.onHide(() => {
                this._backgroundTimestamp = Date.now();
                this._callbacks.onPause();
            });

            tt.onShow(() => {
                const bgTime = Date.now() - this._backgroundTimestamp;

                if (bgTime >= DouyinLifecycle.LONG_ABSENCE_MS) {
                    this._callbacks.onAbort();
                } else {
                    this._callbacks.onResume();
                }
            });

            tt.onMemoryWarning((res: any) => {
                this._callbacks.onMemoryWarning(res?.level || 0);
            });
        } catch (e) {
            // 非抖音环境（开发调试）
            console.warn('[DouyinLifecycle] Platform APIs not available');
        }
    }

    get backgroundTimestamp(): number {
        return this._backgroundTimestamp;
    }
}
