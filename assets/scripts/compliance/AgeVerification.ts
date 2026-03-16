/**
 * AgeVerification.ts - 实名认证检查
 * 接入抖音平台实名能力，未实名通过游玩时长兜底
 */

declare const tt: any;

export enum AgeStatus {
    UNKNOWN = 'unknown',        // 未检查
    ADULT = 'adult',            // 成年
    MINOR = 'minor',            // 未成年
    UNVERIFIED = 'unverified',  // 未实名（按未成年处理）
}

export class AgeVerification {
    private _status: AgeStatus = AgeStatus.UNKNOWN;

    get status(): AgeStatus { return this._status; }
    get isMinor(): boolean {
        return this._status === AgeStatus.MINOR || this._status === AgeStatus.UNVERIFIED;
    }

    /**
     * 查询实名状态
     * 如平台不提供接口则默认 UNVERIFIED
     */
    async check(): Promise<AgeStatus> {
        try {
            // 尝试使用抖音平台实名查询接口
            if (typeof tt !== 'undefined' && tt.checkRealNameAuth) {
                const res = await new Promise<any>((resolve, reject) => {
                    tt.checkRealNameAuth({
                        success: resolve,
                        fail: reject,
                    });
                });

                if (res.isRealName) {
                    this._status = res.isAdult ? AgeStatus.ADULT : AgeStatus.MINOR;
                } else {
                    this._status = AgeStatus.UNVERIFIED;
                }
            } else {
                // 平台不支持，默认未验证
                this._status = AgeStatus.UNVERIFIED;
            }
        } catch (e) {
            console.warn('[AgeVerification] Check failed, fallback to UNVERIFIED');
            this._status = AgeStatus.UNVERIFIED;
        }

        return this._status;
    }

    /** 强制设置状态（调试用或从服务端获取） */
    setStatus(status: AgeStatus): void {
        this._status = status;
    }
}
