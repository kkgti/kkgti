/**
 * DouyinPrivacy.ts - 隐私政策 & 用户协议管理
 * 首次启动必弹，同意后存入本地存储
 */

declare const tt: any;

export class DouyinPrivacy {
    private _accepted: boolean = false;
    private _version: string = '1.0.0';

    get accepted(): boolean { return this._accepted; }

    /** 检查是否已同意隐私政策 */
    checkAccepted(): boolean {
        try {
            const accepted = tt.getStorageSync('privacy_accepted');
            const version = tt.getStorageSync('privacy_version');
            this._accepted = accepted === 'true' && version === this._version;
        } catch (e) {
            this._accepted = false;
        }
        return this._accepted;
    }

    /** 用户同意 */
    accept(): void {
        this._accepted = true;
        try {
            tt.setStorageSync('privacy_accepted', 'true');
            tt.setStorageSync('privacy_version', this._version);
        } catch (e) {
            console.warn('[DouyinPrivacy] Save failed:', e);
        }
    }

    /**
     * 用户拒绝
     * 弹二次确认 → 仍拒绝则退出小游戏
     */
    async reject(): Promise<void> {
        try {
            const res = await new Promise<any>((resolve) => {
                tt.showModal({
                    title: '提示',
                    content: '不同意隐私政策将无法使用本游戏，确定退出吗？',
                    confirmText: '退出',
                    cancelText: '返回',
                    success: resolve,
                });
            });

            if (res.confirm) {
                tt.exitMiniProgram();
            }
            // 取消则返回，让用户重新选择
        } catch (e) {
            console.warn('[DouyinPrivacy] Modal failed:', e);
        }
    }
}
