/**
 * DouyinAuth.ts - 抖音登录/授权
 * 静默登录获取 openid，延迟授权（首次使用社交功能时才弹窗）
 */

declare const tt: any;

export interface AuthResult {
    success: boolean;
    openid?: string;
    nickname?: string;
    avatar?: string;
    isGuest: boolean;      // 未授权用户以"旅行者"身份游玩
}

export class DouyinAuth {
    private _openid: string = '';
    private _nickname: string = '旅行者';
    private _avatar: string = '';
    private _authorized: boolean = false;
    private _loggedIn: boolean = false;

    get openid(): string { return this._openid; }
    get nickname(): string { return this._nickname; }
    get avatar(): string { return this._avatar; }
    get isAuthorized(): boolean { return this._authorized; }
    get isLoggedIn(): boolean { return this._loggedIn; }

    /**
     * 静默登录（不弹窗）
     * 在启动时调用，获取 code → 后端换取 openid
     */
    async login(): Promise<AuthResult> {
        try {
            const res = await new Promise<any>((resolve, reject) => {
                tt.login({
                    success: resolve,
                    fail: reject,
                });
            });

            // 实际项目中应将 res.code 发送到后端换取 openid
            // 这里简化处理
            this._openid = res.anonymousCode || 'local_user';
            this._loggedIn = true;

            return {
                success: true,
                openid: this._openid,
                isGuest: true,
            };
        } catch (err) {
            console.warn('[DouyinAuth] Login failed:', err);
            return { success: false, isGuest: true };
        }
    }

    /**
     * 请求用户授权（获取昵称/头像）
     * 延迟到首次点击排行榜/分享时调用
     */
    async requestUserInfo(): Promise<AuthResult> {
        try {
            const res = await new Promise<any>((resolve, reject) => {
                tt.getUserInfo({
                    success: resolve,
                    fail: reject,
                });
            });

            this._nickname = res.userInfo?.nickName || '旅行者';
            this._avatar = res.userInfo?.avatarUrl || '';
            this._authorized = true;

            return {
                success: true,
                openid: this._openid,
                nickname: this._nickname,
                avatar: this._avatar,
                isGuest: false,
            };
        } catch (err) {
            console.warn('[DouyinAuth] getUserInfo failed:', err);
            return {
                success: false,
                openid: this._openid,
                isGuest: true,
            };
        }
    }
}
