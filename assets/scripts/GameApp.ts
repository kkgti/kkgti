/**
 * GameApp.ts - 游戏主入口
 * 挂载在根场景节点上，控制完整启动流程
 */

import { _decorator, Component } from 'cc';
const { ccclass } = _decorator;

import { SaveManager } from './save/SaveManager';
import { DouyinAuth } from './platform/DouyinAuth';
import { DouyinLifecycle } from './platform/DouyinLifecycle';
import { DouyinAd } from './platform/DouyinAd';
import { DouyinPrivacy } from './platform/DouyinPrivacy';
import { AgeVerification } from './compliance/AgeVerification';
import { AntiAddictionManager } from './compliance/AntiAddictionManager';
import { AudioManager } from './audio/AudioManager';
import { CoinManager } from './progression/CoinManager';
import { AchievementManager } from './progression/AchievementManager';
import { DailyTaskManager } from './progression/DailyTaskManager';
import { LoginRewardManager } from './progression/LoginRewardManager';
import { CollectionManager } from './progression/CollectionManager';
import { RankManager } from './progression/RankManager';
import { LoadingScreen } from './ui/LoadingScreen';
import { PrivacyDialog } from './ui/PrivacyDialog';
import { SceneTransition } from './cocos/SceneTransition';

@ccclass('GameApp')
export class GameApp extends Component {
    // 全局单例引用
    static saveManager: SaveManager = new SaveManager();
    static auth: DouyinAuth = new DouyinAuth();
    static lifecycle: DouyinLifecycle | null = null; // 延迟初始化（需要回调参数）
    static ad: DouyinAd = new DouyinAd();
    static privacy: DouyinPrivacy = new DouyinPrivacy();
    static ageVerify: AgeVerification = new AgeVerification();
    static antiAddiction: AntiAddictionManager = new AntiAddictionManager();
    static audio: AudioManager = new AudioManager();
    static coins: CoinManager = new CoinManager();
    static achievements: AchievementManager = new AchievementManager();
    static dailyTasks: DailyTaskManager = new DailyTaskManager();
    static loginReward: LoginRewardManager = new LoginRewardManager();
    static collection: CollectionManager = new CollectionManager();
    static rank: RankManager = new RankManager();

    private _loading: LoadingScreen = new LoadingScreen();
    private _privacyDialog: PrivacyDialog = new PrivacyDialog();

    async onLoad(): Promise<void> {
        await this._startupFlow();
    }

    /** 是否在抖音小游戏环境中运行 */
    private static _isDouyin(): boolean {
        return typeof (globalThis as any).tt !== 'undefined';
    }

    private async _startupFlow(): Promise<void> {
        const isDouyin = GameApp._isDouyin();
        console.log('[GameApp] Starting... isDouyin:', isDouyin);

        // 1. 显示加载画面（健康忠告 + 适龄提示）
        this._loading.start();
        this._loading.setProgress(0.1, '初始化...');

        // 2. 检查隐私政策（仅抖音环境）
        if (isDouyin) {
            this._loading.setProgress(0.2, '检查隐私政策...');
            GameApp.privacy.checkAccepted();
            if (!GameApp.privacy.accepted) {
                await this._showPrivacyDialog();
            }
        }

        // 3. 静默登录（仅抖音环境）
        if (isDouyin) {
            this._loading.setProgress(0.4, '登录中...');
            await GameApp.auth.login();
        }

        // 4-6. 加载存档 + 初始化系统（包裹在 try/catch 中）
        this._loading.setProgress(0.5, '加载存档...');
        try {
            GameApp.saveManager.loadLocal();
            GameApp.saveManager.checkDailyReset();

            const save = GameApp.saveManager.data;
            console.log('[GameApp] Save loaded, initializing systems...');

            this._loading.setProgress(0.6, '初始化系统...');
            GameApp.coins.init(save.coins);
            GameApp.achievements.init(save.achievementProgress, save.achievementClaimed);
            GameApp.collection.init(
                save.unlockedSkins,
                save.equippedSkin,
                save.equippedEffect,
                save.equippedFrame,
                0, 0,
            );
            GameApp.loginReward.init(save.dailyLoginStreak, save.totalFights, []);
            GameApp.rank.init({
                tierIndex: save.rankTierIndex,
                division: save.rankDivision,
                stars: save.rankStars,
                rewardsClaimed: save.rankRewardsClaimed,
            });
            GameApp.dailyTasks.resetDaily();

            if (isDouyin) {
                this._loading.setProgress(0.7, '检查实名状态...');
                await GameApp.ageVerify.check();
                GameApp.antiAddiction.init(save.totalPlayTimeToday, GameApp.ageVerify.isMinor);
            }

            GameApp.audio.setBGMVolume(save.bgmVolume);
            GameApp.audio.setSFXVolume(save.sfxVolume);
        } catch (err) {
            console.warn('[GameApp] Init error (non-fatal):', err);
        }

        // 7. 设置生命周期监听（仅抖音环境）
        if (isDouyin) {
            this._loading.setProgress(0.8, '初始化平台...');
            this._setupLifecycle();
            GameApp.ad.preloadRewarded();
        }

        // 8. 等待健康忠告展示满2秒
        this._loading.setProgress(1.0, '准备完毕');
        console.log('[GameApp] Waiting for health notice...');
        await this._waitForHealthNotice();

        // 9. 进入游戏
        console.log('[GameApp] Transitioning to game...');
        const save = GameApp.saveManager.data;
        if (!save.tutorialCompleted && GameApp._isDouyin()) {
            // 教程仅在抖音环境首次启动时显示，浏览器预览直接进主菜单
            SceneTransition.goToTutorial();
        } else {
            SceneTransition.goToMainMenu();
        }
    }

    private _showPrivacyDialog(): Promise<void> {
        return new Promise((resolve) => {
            this._privacyDialog.show();
            this._privacyDialog.onAccepted = () => {
                GameApp.privacy.accept();
                resolve();
            };
            this._privacyDialog.onRejected = () => {
                // 用户拒绝后退出，Promise 不会 resolve
            };
        });
    }

    private _waitForHealthNotice(): Promise<void> {
        return new Promise((resolve) => {
            const check = (): void => {
                if (this._loading.getData().canProceed) {
                    resolve();
                } else {
                    setTimeout(check, 100);
                }
            };
            check();
        });
    }

    private _setupLifecycle(): void {
        GameApp.lifecycle = new DouyinLifecycle({
            onPause: () => {
                GameApp.audio.pauseBGM();
                GameApp.saveManager.setBackgroundTimestamp(Date.now());
                GameApp.saveManager.saveLocal();
            },
            onResume: () => {
                GameApp.audio.resumeBGM();
            },
            onAbort: () => {
                // 长时间后台回来，放弃当前对局
                console.warn('[GameApp] Long background, aborting fight');
            },
            onMemoryWarning: (_level: number) => {
                console.warn('[GameApp] Memory warning received');
            },
        });
        GameApp.lifecycle.register();
    }
}
