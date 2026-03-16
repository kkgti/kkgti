/**
 * LoadingScreen.ts - 加载画面
 * 品牌logo + 进度条 + 健康游戏忠告 + 适龄提示
 * 水墨风格，中央logo，底部细进度条 + 百分比
 */

import { HEALTH_NOTICE, AGE_RATING, HEALTH_NOTICE_MIN_DURATION } from '../compliance/HealthReminder';

export interface LoadingScreenData {
    progress: number;         // 0-1
    statusText: string;       // "加载中..."
    showHealthNotice: boolean;
    showAgeRating: boolean;
    canProceed: boolean;      // 健康忠告展示够2秒后可继续
}

export class LoadingScreen {
    private _progress: number = 0;
    private _statusText: string = '加载中...';
    private _healthNoticeStartTime: number = 0;
    private _healthNoticeShown: boolean = false;

    /** 获取渲染数据 */
    getData(): LoadingScreenData {
        const elapsed = this._healthNoticeShown
            ? (Date.now() - this._healthNoticeStartTime) / 1000
            : 0;

        return {
            progress: this._progress,
            statusText: this._statusText,
            showHealthNotice: this._healthNoticeShown,
            showAgeRating: this._healthNoticeShown,
            canProceed: this._progress >= 1.0 && elapsed >= HEALTH_NOTICE_MIN_DURATION,
        };
    }

    /** 开始展示 */
    start(): void {
        this._progress = 0;
        this._statusText = '加载中...';
        this._healthNoticeStartTime = Date.now();
        this._healthNoticeShown = true;
    }

    /** 更新加载进度 */
    setProgress(progress: number, text?: string): void {
        this._progress = Math.max(0, Math.min(1, progress));
        if (text) this._statusText = text;
    }

    /** 获取健康忠告文本（供渲染层使用） */
    static getHealthNotice(): string { return HEALTH_NOTICE; }
    static getAgeRating(): string { return AGE_RATING; }
}
