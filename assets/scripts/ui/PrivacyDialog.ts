/**
 * PrivacyDialog.ts - 隐私政策弹窗
 * 首次启动必弹，不同意→二次确认→退出
 */

declare const tt: any;

export interface PrivacyDialogData {
    visible: boolean;
    showDoubleConfirm: boolean;
    title: string;
    content: string;
}

export class PrivacyDialog {
    private _visible: boolean = false;
    private _showDoubleConfirm: boolean = false;

    /** 同意/不同意回调 */
    onAccepted: (() => void) | null = null;
    onRejected: (() => void) | null = null;

    get visible(): boolean { return this._visible; }

    getData(): PrivacyDialogData {
        return {
            visible: this._visible,
            showDoubleConfirm: this._showDoubleConfirm,
            title: '用户协议与隐私政策',
            content: [
                '欢迎来到格斗小游戏！',
                '',
                '在使用前，请阅读并同意',
                '《用户协议》和《隐私政策》',
                '',
                '我们将收集以下信息：',
                '· 设备标识符（用于登录）',
                '· 游戏数据（用于存档和排行榜）',
            ].join('\n'),
        };
    }

    /** 显示隐私弹窗 */
    show(): void {
        this._visible = true;
        this._showDoubleConfirm = false;
    }

    /** 用户点击"同意并继续" */
    accept(): void {
        this._visible = false;
        this._showDoubleConfirm = false;
        if (this.onAccepted) this.onAccepted();
    }

    /** 用户点击"不同意" */
    reject(): void {
        if (!this._showDoubleConfirm) {
            // 第一次不同意 → 弹二次确认
            this._showDoubleConfirm = true;
            return;
        }

        // 二次确认仍不同意 → 退出
        this._visible = false;
        if (this.onRejected) this.onRejected();
        try {
            tt.exitMiniProgram();
        } catch (e) {
            console.warn('[PrivacyDialog] Exit failed');
        }
    }

    /** 二次确认中用户点"再想想"（回到主弹窗） */
    cancelReject(): void {
        this._showDoubleConfirm = false;
    }
}
