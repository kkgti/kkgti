/**
 * FighterRenderer.ts - 角色渲染 Cocos 组件
 * 位置插值 + 精灵表动画播放 + 朝向翻转
 *
 * 坐标转换说明：
 *   游戏逻辑坐标: x=160~1120 (屏幕像素), y=0(地面), y<0(空中)
 *   Cocos UI坐标:  中心(0,0), x:-640~640, y:-360~360
 *   转换: cocosX = gameX - 640,  cocosY = gameY + GROUND_VISUAL_Y
 */

import { _decorator, Component, Vec3 } from 'cc';
const { ccclass } = _decorator;

import { Fighter } from '../fighter/Fighter';
import { lerp } from '../utils/MathUtils';
import { SpriteSheetAnimator, CharacterAnimConfig } from './SpriteSheetAnimator';

/** 地面线在 Cocos UI 中的 Y 坐标 (FighterLayer 中心为0, 地面线在 bottom=100 处) */
const GROUND_VISUAL_Y = -260;
/** 设计分辨率宽度的一半，用于 X 轴偏移 */
const HALF_WIDTH = 640;

@ccclass('FighterRenderer')
export class FighterRenderer extends Component {
    private _fighter: Fighter = null!;
    private _animator: SpriteSheetAnimator = null!;
    private _renderPos = new Vec3();
    private _lastAnimName: string = '';

    /** 初始化：传入 Fighter 逻辑对象和动画配置 */
    async init(fighter: Fighter, animConfig: CharacterAnimConfig): Promise<void> {
        this._fighter = fighter;

        // 添加或获取 SpriteSheetAnimator
        this._animator = this.node.getComponent(SpriteSheetAnimator)
            || this.node.addComponent(SpriteSheetAnimator);

        await this._animator.init(animConfig);

        // 监听 Fighter 的动画播放回调
        fighter.onPlayAnimation = (name: string) => {
            this._playMapped(name);
        };

        // 播放初始 idle
        this._animator.play('idle');
        this._lastAnimName = 'idle';
    }

    /** 将 Fighter 状态名映射到动画名并播放 */
    private _playMapped(stateName: string): void {
        // 状态名 → 动画名映射表
        // 左侧 = playAnimation() 传入的名称（来自各状态的 stateId 或硬编码名）
        // 右侧 = CharacterAnimConfig 中的 key
        const map: Record<string, string> = {
            'idle': 'idle',
            'run': 'run',
            'walk_forward': 'walk',
            'walk_backward': 'walk',
            'dash': 'dash',
            'dash_forward': 'dash',
            'dash_backward': 'dash',
            'jump': 'jump_up',
            'jump_up': 'jump_up',
            'jump_forward': 'jump_up',
            'jump_backward': 'jump_up',
            'fall': 'fall',
            'landing': 'landing',
            'landing_lag': 'landing',
            'attack_light_1': 'attack_light_1',
            'attack_light_2': 'attack_light_2',
            'attack_light_3': 'attack_light_3',
            'attack_heavy': 'attack_heavy',
            'attack_ex': 'attack_ex',
            'attack_super': 'attack_super',
            'jump_attack_light': 'air_attack',
            'jump_attack_heavy': 'air_attack',
            'block': 'block',
            'block_hit': 'block_hit',
            'hurt': 'hurt',
            'hurt_light': 'hurt',
            'hurt_heavy': 'hurt',
            'hurt_launch': 'hurt',
            'launched': 'hurt',
            'knockdown': 'knockdown',
            'getup': 'getup',
            'guard_broken': 'guard_broken',
            'guard_break': 'guard_broken',
            'guard_cancel': 'dash',
            'throw': 'throw_attack',
            'throw_attack': 'throw_attack',
            'throw_tech': 'hurt',
            'thrown': 'hurt',
            'wakeup_roll': 'dash',
            'air_recovery': 'jump_up',
            'death': 'death',
        };

        const animName = map[stateName] || stateName;

        if (animName !== this._lastAnimName) {
            this._animator.play(animName);
            this._lastAnimName = animName;
        }
    }

    /** 每渲染帧调用：插值位置 + 更新朝向 */
    renderUpdate(alpha: number): void {
        if (!this._fighter) return;

        const f = this._fighter;

        // 位置插值 (游戏逻辑坐标)
        const gameX = lerp(f.prevPosition.x, f.position.x, alpha);
        const gameY = lerp(f.prevPosition.y, f.position.y, alpha);

        // 游戏逻辑坐标 → Cocos UI 坐标
        const cocosX = gameX - HALF_WIDTH;
        const cocosY = GROUND_VISUAL_Y - gameY;  // gameY=0→地面, gameY<0→空中(Cocos中向上)

        this._renderPos.set(cocosX, cocosY, 0);
        this.node.setPosition(this._renderPos);

        // 朝向翻转
        if (this._animator) {
            this._animator.flipX = !f.facingRight;
        }
    }
}
