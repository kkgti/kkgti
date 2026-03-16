/**
 * StageManager.ts - 场地边界与角落管理
 * 场地宽960px (160~1120)，角落判定10px
 */

import { DEFAULT_FIGHT_CONFIG } from '../data/FightConfig';

export class StageManager {
    private _left: number;
    private _right: number;
    private _cornerThreshold: number;
    private _groundY: number;

    constructor(
        left: number = DEFAULT_FIGHT_CONFIG.stageLeft,
        right: number = DEFAULT_FIGHT_CONFIG.stageRight,
        cornerThreshold: number = DEFAULT_FIGHT_CONFIG.cornerThreshold,
        groundY: number = DEFAULT_FIGHT_CONFIG.groundY,
    ) {
        this._left = left;
        this._right = right;
        this._cornerThreshold = cornerThreshold;
        this._groundY = groundY;
    }

    get left(): number { return this._left; }
    get right(): number { return this._right; }
    get groundY(): number { return this._groundY; }
    get width(): number { return this._right - this._left; }
    get centerX(): number { return (this._left + this._right) / 2; }

    /** 将角色X坐标钳制在场地内 */
    clampPosition(x: number, pushBoxHalfWidth: number): number {
        const minX = this._left + pushBoxHalfWidth;
        const maxX = this._right - pushBoxHalfWidth;
        return Math.max(minX, Math.min(maxX, x));
    }

    /** 是否处于角落 (pushBox外边缘距边界 ≤ threshold) */
    isInCorner(x: number, pushBoxHalfWidth: number): boolean {
        const leftEdge = x - pushBoxHalfWidth;
        const rightEdge = x + pushBoxHalfWidth;
        return (leftEdge - this._left <= this._cornerThreshold) ||
               (this._right - rightEdge <= this._cornerThreshold);
    }

    /** 获取角落侧 */
    getCornerSide(x: number, pushBoxHalfWidth: number): 'left' | 'right' | null {
        const leftEdge = x - pushBoxHalfWidth;
        const rightEdge = x + pushBoxHalfWidth;
        if (leftEdge - this._left <= this._cornerThreshold) return 'left';
        if (this._right - rightEdge <= this._cornerThreshold) return 'right';
        return null;
    }

    /**
     * 角落击退解算
     * 规则:
     *   - 角落中的角色不后移
     *   - 角落投技击退减半（200→100）
     */
    resolveCornerKnockback(
        attackerX: number,
        defenderX: number,
        knockbackForce: number,
        pushBoxHalfWidth: number,
        isThrow: boolean,
    ): { attackerDisplace: number; defenderDisplace: number } {
        const defenderInCorner = this.isInCorner(defenderX, pushBoxHalfWidth);
        const direction = defenderX > attackerX ? 1 : -1; // 击退方向

        if (defenderInCorner) {
            // 角落中：守方不动，攻方也不动（保持压制距离）
            const force = isThrow ? knockbackForce * 0.5 : 0;
            return {
                attackerDisplace: 0,
                defenderDisplace: force * direction,
            };
        }

        // 正常击退
        return {
            attackerDisplace: 0,
            defenderDisplace: knockbackForce * direction,
        };
    }

    /** 获取回合开始时双方初始位置 */
    getStartPositions(): { p1X: number; p2X: number; y: number } {
        const offset = this.width * 0.25;
        return {
            p1X: this.centerX - offset,
            p2X: this.centerX + offset,
            y: this._groundY,
        };
    }
}
