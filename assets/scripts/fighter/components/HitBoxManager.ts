/**
 * HitBoxManager.ts - 攻击判定框 / 受击判定框管理
 * HitBox: 攻击到达区域（仅攻击激活帧期间存在）
 * HurtBox: 角色受击区域（始终存在）
 * 每帧主动检测重叠，不依赖物理引擎
 */

import { AABB } from '../../utils/AABB';

/** 判定框定义（相对于角色中心的偏移） */
export interface BoxDef {
    offsetX: number;   // 相对角色中心的X偏移（面朝右时）
    offsetY: number;   // 相对角色中心的Y偏移
    width: number;
    height: number;
}

export interface HitResult {
    hit: boolean;
    hitBoxName: string;
    hurtBoxName: string;
}

export class HitBoxManager {
    /** 受击框（始终激活） */
    private hurtBoxDefs: Map<string, BoxDef> = new Map();
    private hurtBoxes: Map<string, AABB> = new Map();

    /** 攻击框（仅攻击激活帧存在） */
    private hitBoxDefs: Map<string, BoxDef> = new Map();
    private activeHitBoxes: Map<string, AABB> = new Map();

    private _posX: number = 0;
    private _posY: number = 0;
    private _facingRight: boolean = true;

    /** 注册受击框定义 */
    setHurtBoxDef(name: string, def: BoxDef): void {
        this.hurtBoxDefs.set(name, def);
        this.hurtBoxes.set(name, new AABB());
    }

    /** 激活攻击框 */
    activateHitBox(name: string, def: BoxDef): void {
        this.hitBoxDefs.set(name, def);
        this.activeHitBoxes.set(name, new AABB());
        this._updateBox(name, def, this.activeHitBoxes.get(name)!);
    }

    /** 取消指定攻击框 */
    deactivateHitBox(name: string): void {
        this.hitBoxDefs.delete(name);
        this.activeHitBoxes.delete(name);
    }

    /** 取消所有攻击框 */
    deactivateAllHitBoxes(): void {
        this.hitBoxDefs.clear();
        this.activeHitBoxes.clear();
    }

    getActiveHitBoxes(): Map<string, AABB> {
        return this.activeHitBoxes;
    }

    getHurtBoxes(): Map<string, AABB> {
        return this.hurtBoxes;
    }

    /** 更新所有框的世界坐标 */
    updatePosition(x: number, y: number, facingRight: boolean): void {
        this._posX = x;
        this._posY = y;
        this._facingRight = facingRight;

        // 更新受击框
        for (const [name, def] of this.hurtBoxDefs) {
            this._updateBox(name, def, this.hurtBoxes.get(name)!);
        }
        // 更新攻击框
        for (const [name, def] of this.hitBoxDefs) {
            this._updateBox(name, def, this.activeHitBoxes.get(name)!);
        }
    }

    /** 检测我方攻击框是否命中对方受击框 */
    checkHit(otherHurtBoxes: Map<string, AABB>): HitResult | null {
        for (const [hitName, hitBox] of this.activeHitBoxes) {
            for (const [hurtName, hurtBox] of otherHurtBoxes) {
                if (hitBox.overlaps(hurtBox)) {
                    return { hit: true, hitBoxName: hitName, hurtBoxName: hurtName };
                }
            }
        }
        return null;
    }

    /** 内部：根据定义和角色位置/朝向计算世界坐标AABB */
    private _updateBox(name: string, def: BoxDef, aabb: AABB): void {
        // 面朝左时翻转 X 偏移
        const offsetX = this._facingRight ? def.offsetX : -def.offsetX;
        aabb.set(
            this._posX + offsetX,
            this._posY + def.offsetY,
            def.width,
            def.height,
        );
    }
}
