/**
 * SceneTransition.ts - 场景切换工具
 * 封装 Cocos director.loadScene + 简单渐变过渡
 */

import { _decorator, director, Node, UIOpacity, tween, find, Color, Sprite, Size, UITransform } from 'cc';

export class SceneTransition {
    private static _transitioning: boolean = false;

    /** 当前对战模式 */
    static currentFightMode: string = 'quick';

    /** 进入对战 */
    static goToFight(mode: string = 'quick'): void {
        this.currentFightMode = mode;
        this._transition('FightScene');
    }

    /** 回到主菜单 */
    static goToMainMenu(): void {
        this._transition('MainMenuScene');
    }

    /** 进入教学 */
    static goToTutorial(): void {
        this._transition('TutorialScene');
    }

    /** 进入设置 */
    static goToSettings(): void {
        this._transition('SettingsScene');
    }

    /** 进入练习模式 */
    static goToPractice(): void {
        this.currentFightMode = 'practice';
        this._transition('FightScene');
    }

    /** 带渐变的场景切换 */
    private static _transition(sceneName: string, fadeDuration: number = 0.3): void {
        if (this._transitioning) return;
        this._transitioning = true;

        // 创建全屏黑色遮罩
        const canvas = find('Canvas');
        if (!canvas) {
            director.loadScene(sceneName, () => {
                this._transitioning = false;
            });
            return;
        }

        const mask = new Node('TransitionMask');
        canvas.addChild(mask);

        const sprite = mask.addComponent(Sprite);
        sprite.color = new Color(0, 0, 0, 255);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;

        const uiTransform = mask.getComponent(UITransform) || mask.addComponent(UITransform);
        uiTransform.setContentSize(new Size(1280, 720));
        mask.setSiblingIndex(9999); // 最顶层

        const opacity = mask.addComponent(UIOpacity);
        opacity.opacity = 0;

        // 淡入黑屏 → 加载场景 → 淡出
        tween(opacity)
            .to(fadeDuration, { opacity: 255 })
            .call(() => {
                director.loadScene(sceneName, () => {
                    this._transitioning = false;
                    // 新场景加载后遮罩已销毁，无需淡出
                });
            })
            .start();
    }
}
