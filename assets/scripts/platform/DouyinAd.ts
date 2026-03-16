/**
 * DouyinAd.ts - 广告管理
 * 激励视频 / Banner / 插屏 三种广告类型
 * 唯一变现方式，无内购
 */

declare const tt: any;

export enum AdType {
    REWARDED = 'rewarded',
    BANNER = 'banner',
    INTERSTITIAL = 'interstitial',
}

export class DouyinAd {
    private _rewardedAd: any = null;
    private _bannerAd: any = null;
    private _interstitialAd: any = null;

    /** 每日广告计数 */
    private _dailyRewardedCount: number = 0;
    private _dailyMaxRewarded: number = 15;
    private _lastInterstitialTime: number = 0;
    private _fightsSinceLastInterstitial: number = 0;

    /** 广告单元 ID（需替换为实际值） */
    private _rewardedAdId: string = '';
    private _bannerAdId: string = '';
    private _interstitialAdId: string = '';

    /** 初始化广告实例 */
    init(rewardedId: string, bannerId: string, interstitialId: string): void {
        this._rewardedAdId = rewardedId;
        this._bannerAdId = bannerId;
        this._interstitialAdId = interstitialId;
    }

    /** 预加载激励视频（进入对战前调用） */
    preloadRewarded(): void {
        try {
            if (!this._rewardedAdId) return;
            this._rewardedAd = tt.createRewardedVideoAd({ adUnitId: this._rewardedAdId });
            this._rewardedAd.load().catch(() => {});
        } catch (e) {
            console.warn('[DouyinAd] Preload rewarded failed:', e);
        }
    }

    /**
     * 显示激励视频广告
     * @returns Promise<boolean> 是否完整观看
     */
    async showRewarded(): Promise<boolean> {
        if (this._dailyRewardedCount >= this._dailyMaxRewarded) {
            console.warn('[DouyinAd] Daily rewarded limit reached');
            return false;
        }

        if (!this._rewardedAd) {
            this.preloadRewarded();
            return false;
        }

        try {
            await this._rewardedAd.show();

            return new Promise<boolean>((resolve) => {
                this._rewardedAd.onClose((res: any) => {
                    const completed = res && res.isEnded;
                    if (completed) {
                        this._dailyRewardedCount++;
                    }
                    resolve(!!completed);
                    // 预加载下一个
                    this._rewardedAd.load().catch(() => {});
                });
            });
        } catch (e) {
            console.warn('[DouyinAd] Show rewarded failed:', e);
            this._rewardedAd.load().catch(() => {});
            return false;
        }
    }

    /** 显示 Banner 广告（非对战画面） */
    showBanner(): void {
        try {
            if (!this._bannerAdId) return;
            if (!this._bannerAd) {
                this._bannerAd = tt.createBannerAd({
                    adUnitId: this._bannerAdId,
                    style: { left: 0, top: 0, width: 320 },
                });
            }
            this._bannerAd.show().catch(() => {});
        } catch (e) {
            console.warn('[DouyinAd] Show banner failed:', e);
        }
    }

    /** 隐藏 Banner */
    hideBanner(): void {
        if (this._bannerAd) {
            this._bannerAd.hide();
        }
    }

    /**
     * 尝试显示插屏广告
     * 规则: 每3场对战后，最短间隔5分钟
     */
    tryShowInterstitial(): void {
        this._fightsSinceLastInterstitial++;

        if (this._fightsSinceLastInterstitial < 3) return;

        const now = Date.now();
        if (now - this._lastInterstitialTime < 5 * 60 * 1000) return;

        try {
            if (!this._interstitialAdId) return;
            if (!this._interstitialAd) {
                this._interstitialAd = tt.createInterstitialAd({ adUnitId: this._interstitialAdId });
            }
            this._interstitialAd.show().then(() => {
                this._lastInterstitialTime = now;
                this._fightsSinceLastInterstitial = 0;
            }).catch(() => {});
        } catch (e) {
            console.warn('[DouyinAd] Show interstitial failed:', e);
        }
    }

    /** 能否显示激励视频 */
    canShowRewarded(): boolean {
        return this._dailyRewardedCount < this._dailyMaxRewarded && !!this._rewardedAd;
    }

    /** 重置每日计数（00:00调用） */
    resetDaily(): void {
        this._dailyRewardedCount = 0;
    }

    /** 销毁所有广告实例 */
    destroy(): void {
        if (this._rewardedAd) { this._rewardedAd.destroy(); this._rewardedAd = null; }
        if (this._bannerAd) { this._bannerAd.destroy(); this._bannerAd = null; }
        if (this._interstitialAd) { this._interstitialAd.destroy(); this._interstitialAd = null; }
    }
}
