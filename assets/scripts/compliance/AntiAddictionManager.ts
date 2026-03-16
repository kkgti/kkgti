/**
 * AntiAddictionManager.ts - 防沉迷系统
 * 时长提醒 + 宵禁 + 未成年人限制
 */

declare const tt: any;

export enum ReminderLevel {
    NONE = 0,
    BANNER_30MIN = 1,        // 30分钟顶部提示
    POPUP_60MIN = 2,         // 60分钟弹窗
    FORCE_PAUSE_90MIN = 3,   // 90分钟强制暂停15秒
    FORCE_EXIT = 4,          // 达到上限强制退出
}

export class AntiAddictionManager {
    private _totalPlayTime: number = 0;    // 今日累计（秒）
    private _sessionStart: number = 0;
    private _lastCheckTime: number = 0;
    private _isMinor: boolean = false;

    // 未成年人每日上限
    private _dailyLimit: number = 5400;    // 默认1.5小时
    private _curfewStart: number = 22;     // 22:00
    private _curfewEnd: number = 8;        // 次日8:00

    /** 提醒回调 */
    onReminder: ((level: ReminderLevel, message: string) => void) | null = null;
    /** 强制退出回调 */
    onForceExit: (() => void) | null = null;

    /** 初始化 */
    init(savedPlayTime: number, isMinor: boolean): void {
        this._totalPlayTime = savedPlayTime;
        this._sessionStart = Date.now();
        this._lastCheckTime = Date.now();
        this._isMinor = isMinor;

        // 法定节假日可调整为3小时
        if (isMinor) {
            this._dailyLimit = 5400; // 1.5小时
        }
    }

    /** 定期检查（建议每30秒调用一次） */
    update(): ReminderLevel {
        const now = Date.now();
        const elapsed = (now - this._lastCheckTime) / 1000;
        this._lastCheckTime = now;
        this._totalPlayTime += elapsed;

        // 宵禁检查
        if (this._isMinor && this._isCurfew()) {
            if (this.onReminder) {
                this.onReminder(ReminderLevel.FORCE_EXIT, '当前为限制游玩时段(22:00-8:00)，请明天再来');
            }
            if (this.onForceExit) this.onForceExit();
            return ReminderLevel.FORCE_EXIT;
        }

        // 时长检查
        const minutes = this._totalPlayTime / 60;

        if (this._isMinor && this._totalPlayTime >= this._dailyLimit) {
            if (this.onReminder) {
                this.onReminder(ReminderLevel.FORCE_EXIT, '今日游玩时间已达上限，明天再来吧');
            }
            if (this.onForceExit) this.onForceExit();
            return ReminderLevel.FORCE_EXIT;
        }

        if (minutes >= 90 && minutes < 91) {
            if (this.onReminder) {
                this.onReminder(ReminderLevel.FORCE_PAUSE_90MIN, '您已连续游玩90分钟，请休息一下');
            }
            return ReminderLevel.FORCE_PAUSE_90MIN;
        }

        if (minutes >= 60 && minutes < 61) {
            if (this.onReminder) {
                this.onReminder(ReminderLevel.POPUP_60MIN, '您已连续游玩1小时，建议休息一下');
            }
            return ReminderLevel.POPUP_60MIN;
        }

        if (minutes >= 30 && minutes < 31) {
            if (this.onReminder) {
                this.onReminder(ReminderLevel.BANNER_30MIN, '您已游玩30分钟，注意休息');
            }
            return ReminderLevel.BANNER_30MIN;
        }

        return ReminderLevel.NONE;
    }

    /** 获取今日累计游玩时间（秒） */
    getTotalPlayTime(): number {
        return this._totalPlayTime;
    }

    /** 宵禁检查 */
    private _isCurfew(): boolean {
        const hour = new Date().getHours();
        return hour >= this._curfewStart || hour < this._curfewEnd;
    }
}
