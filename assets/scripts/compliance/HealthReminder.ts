/**
 * HealthReminder.ts - 健康游戏提醒
 * Loading画面展示健康游戏忠告 + 适龄提示
 */

export const HEALTH_NOTICE = `健康游戏忠告
抵制不良游戏  拒绝盗版游戏
注意自我保护  谨防受骗上当
适度游戏益脑  沉迷游戏伤身
合理安排时间  享受健康生活`;

export const AGE_RATING = '适龄提示: 12+';
export const AGE_RATING_DETAIL = '本游戏含轻度格斗场景';

export const HEALTH_NOTICE_MIN_DURATION = 2.0; // 最少展示2秒

export class HealthReminder {
    private _shown: boolean = false;
    private _showTime: number = 0;

    get hasBeenShown(): boolean { return this._shown; }

    /** 标记开始展示 */
    startShow(): void {
        this._showTime = Date.now();
        this._shown = false;
    }

    /** 检查是否已满足最小展示时间 */
    canDismiss(): boolean {
        const elapsed = (Date.now() - this._showTime) / 1000;
        return elapsed >= HEALTH_NOTICE_MIN_DURATION;
    }

    /** 标记已展示完毕 */
    markShown(): void {
        this._shown = true;
    }

    /** 关于页面信息 */
    static getAboutInfo(): {
        gameName: string;
        version: string;
        developer: string;
        email: string;
        ageRating: string;
        healthNotice: string;
    } {
        return {
            gameName: '格斗小游戏',
            version: 'v1.0.0',
            developer: '',
            email: '',
            ageRating: `${AGE_RATING}\n${AGE_RATING_DETAIL}`,
            healthNotice: HEALTH_NOTICE,
        };
    }
}
