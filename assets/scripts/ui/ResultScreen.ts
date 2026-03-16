/**
 * ResultScreen.ts - 对战结算画面
 * 展示胜负、回合结果、战绩统计、金币奖励
 */

export interface RoundResult {
    winner: 'p1' | 'p2';
}

export interface ResultScreenData {
    won: boolean;
    rounds: RoundResult[];     // 各回合结果
    bestCombo: number;
    totalDamage: number;
    duration: number;          // 总用时（秒）
    baseCoins: number;
    doubleAdAvailable: boolean;
    shareAvailable: boolean;
}

export enum ResultAction {
    REMATCH = 'rematch',
    SHARE = 'share',
    DOUBLE_COINS = 'double_coins',
    BACK_TO_MENU = 'back_to_menu',
}

export class ResultScreen {
    private _data: ResultScreenData | null = null;
    private _doubleUsed: boolean = false;

    onAction: ((action: ResultAction) => void) | null = null;

    get data(): ResultScreenData | null { return this._data; }

    /** 显示结算画面 */
    show(data: ResultScreenData): void {
        this._data = data;
        this._doubleUsed = false;
    }

    hide(): void {
        this._data = null;
    }

    /** 用户点击操作按钮 */
    handleAction(action: ResultAction): void {
        if (action === ResultAction.DOUBLE_COINS) {
            if (this._doubleUsed) return;
            this._doubleUsed = true;
        }
        if (this.onAction) this.onAction(action);
    }

    /** 获取显示用的时间格式 (M:SS) */
    static formatDuration(seconds: number): string {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    }

    /** 获取金币文本 */
    getCoinsText(): string {
        if (!this._data) return '';
        if (this._doubleUsed) {
            return `获得金币: ${this._data.baseCoins * 2} (×2)`;
        }
        return `获得金币: ${this._data.baseCoins}`;
    }
}
