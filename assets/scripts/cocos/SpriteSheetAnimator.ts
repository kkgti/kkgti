/**
 * SpriteSheetAnimator.ts - 运行时精灵表动画器
 * 从水平精灵表 PNG 切割帧，逐帧播放动画
 */

import {
    _decorator, Component, Sprite, SpriteFrame, Texture2D,
    Rect, Size, Vec2, resources, ImageAsset, UITransform,
} from 'cc';

const { ccclass } = _decorator;

/** 单个动画的定义 */
export interface AnimDef {
    /** resources 下的路径（不含扩展名） */
    path: string;
    /** 帧宽度 */
    frameW: number;
    /** 帧高度 */
    frameH: number;
    /** 帧数 */
    count: number;
    /** 每秒帧数 */
    fps: number;
    /** 是否循环 */
    loop: boolean;
}

/** 角色动画配置 */
export interface CharacterAnimConfig {
    [animName: string]: AnimDef;
}

/** 缓存的帧数组 */
interface CachedAnim {
    frames: SpriteFrame[];
    fps: number;
    loop: boolean;
}

/** 全局纹理缓存，避免同一张图重复创建 Texture2D */
const _textureCache: Map<string, Texture2D> = new Map();

@ccclass('SpriteSheetAnimator')
export class SpriteSheetAnimator extends Component {
    private _sprite: Sprite | null = null;
    private _anims: Map<string, CachedAnim> = new Map();
    private _currentAnim: string = '';
    private _frameIndex: number = 0;
    private _elapsed: number = 0;
    private _playing: boolean = false;
    private _onComplete: (() => void) | null = null;
    private _flipX: boolean = false;

    /** 当前播放的动画名 */
    get currentAnim(): string { return this._currentAnim; }
    get isPlaying(): boolean { return this._playing; }

    /** 初始化：加载所有动画的精灵表并切帧 */
    async init(config: CharacterAnimConfig): Promise<void> {
        this._sprite = this.node.getComponent(Sprite);
        if (!this._sprite) {
            this._sprite = this.node.addComponent(Sprite);
            this._sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        }

        // 设置锚点到底部中心，让位置坐标对应角色脚底
        const ut = this.node.getComponent(UITransform);
        if (ut) {
            ut.setAnchorPoint(0.5, 0);
        }

        const loadPromises: Promise<void>[] = [];

        for (const [name, def] of Object.entries(config)) {
            loadPromises.push(this._loadAnim(name, def));
        }

        await Promise.all(loadPromises);
    }

    private _loadAnim(name: string, def: AnimDef): Promise<void> {
        return new Promise((resolve) => {
            // 检查纹理缓存
            const cached = _textureCache.get(def.path);
            if (cached) {
                this._buildFrames(name, def, cached);
                resolve();
                return;
            }

            // Cocos 3.x: 图片在 resources 中是 ImageAsset
            resources.load(def.path, ImageAsset, (err, imageAsset) => {
                if (err || !imageAsset) {
                    console.warn(`[Anim] Failed to load ${name}: ${def.path}`);
                    resolve();
                    return;
                }

                // 检查是否有其他并行加载已缓存
                let texture = _textureCache.get(def.path);
                if (!texture) {
                    texture = new Texture2D();
                    texture.image = imageAsset;
                    _textureCache.set(def.path, texture);
                }

                this._buildFrames(name, def, texture);
                resolve();
            });
        });
    }

    private _buildFrames(name: string, def: AnimDef, texture: Texture2D): void {
        const frames: SpriteFrame[] = [];
        for (let i = 0; i < def.count; i++) {
            const sf = new SpriteFrame();
            sf.texture = texture;
            // 使用 reset 确保裁切区域和尺寸在引擎内部正确初始化
            sf.reset({
                texture,
                rect: new Rect(i * def.frameW, 0, def.frameW, def.frameH),
                originalSize: new Size(def.frameW, def.frameH),
                offset: new Vec2(0, 0),
                isRotate: false,
            });
            frames.push(sf);
        }

        this._anims.set(name, {
            frames,
            fps: def.fps,
            loop: def.loop,
        });
    }

    /** 播放指定动画 */
    play(name: string, onComplete?: () => void): void {
        // 如果已经在播放同一个循环动画，不重置
        if (name === this._currentAnim && this._playing) {
            const anim = this._anims.get(name);
            if (anim && anim.loop) return;
        }

        const anim = this._anims.get(name);
        if (!anim) {
            // 找不到动画时尝试 fallback 到 idle
            if (name !== 'idle') {
                this.play('idle');
            }
            return;
        }

        this._currentAnim = name;
        this._frameIndex = 0;
        this._elapsed = 0;
        this._playing = true;
        this._onComplete = onComplete || null;
        this._applyFrame(anim);
    }

    /** 停止播放 */
    stop(): void {
        this._playing = false;
    }

    /** 设置水平翻转（面向左/右） */
    set flipX(val: boolean) {
        if (this._flipX === val) return;  // 避免不必要的 setScale
        this._flipX = val;
        if (this.node) {
            const sx = val ? -1 : 1;
            const scale = this.node.scale;
            this.node.setScale(sx * Math.abs(scale.x), scale.y, scale.z);
        }
    }

    get flipX(): boolean {
        return this._flipX;
    }

    update(dt: number): void {
        if (!this._playing) return;

        const anim = this._anims.get(this._currentAnim);
        if (!anim || anim.frames.length === 0) return;

        this._elapsed += dt;
        const frameDuration = 1.0 / anim.fps;

        if (this._elapsed >= frameDuration) {
            this._elapsed -= frameDuration;
            this._frameIndex++;

            if (this._frameIndex >= anim.frames.length) {
                if (anim.loop) {
                    this._frameIndex = 0;
                } else {
                    this._frameIndex = anim.frames.length - 1;
                    this._playing = false;
                    if (this._onComplete) {
                        this._onComplete();
                        this._onComplete = null;
                    }
                    return;
                }
            }

            this._applyFrame(anim);
        }
    }

    private _applyFrame(anim: CachedAnim): void {
        if (this._sprite && anim.frames[this._frameIndex]) {
            this._sprite.spriteFrame = anim.frames[this._frameIndex];
        }
    }
}
