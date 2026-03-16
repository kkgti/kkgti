/**
 * PushBoxManager.ts - 推箱子碰撞管理
 * 防止两个角色重叠穿模，在所有状态下都激活（含倒地、受击）
 */

import { AABB } from '../../utils/AABB';

/** Push Box 尺寸（宽度需大于角色视觉宽度的 1/3 以防止视觉重叠） */
const PUSH_BOX_WIDTH = 60;
const PUSH_BOX_HEIGHT = 80;

export class PushBoxManager {
    private _pushBox: AABB;

    constructor() {
        this._pushBox = new AABB(0, 0, PUSH_BOX_WIDTH, PUSH_BOX_HEIGHT);
    }

    get pushBox(): AABB {
        return this._pushBox;
    }

    get halfWidth(): number {
        return PUSH_BOX_WIDTH / 2;
    }

    /** 更新推箱子的世界位置 */
    updatePosition(x: number, y: number): void {
        this._pushBox.x = x;
        this._pushBox.y = y;
    }

    /** 检测与另一个推箱子的重叠量（0 = 无重叠） */
    checkOverlap(other: PushBoxManager): number {
        const overlap = this._pushBox.getOverlap(other._pushBox);
        if (!overlap) return 0;
        return overlap.x;
    }

    /**
     * 解算推箱子碰撞位移
     * 规则:
     *   - 正常: 双方各推 overlap/2
     *   - 一方背靠墙: 靠墙方不动，另一方推满 overlap
     *
     * @returns 各自X方向位移量 (正=向右, 负=向左)
     */
    static resolvePushCollision(
        pushA: AABB,
        pushB: AABB,
        isAInCorner: boolean,
        isBInCorner: boolean,
    ): { displaceA: number; displaceB: number } {
        const overlap = pushA.getOverlap(pushB);
        if (!overlap || overlap.x <= 0) {
            return { displaceA: 0, displaceB: 0 };
        }

        const amount = overlap.x;
        // A 在 B 左边则 A 向左推（负），B 向右推（正）
        const aIsLeft = pushA.x < pushB.x;

        if (isAInCorner && !isBInCorner) {
            // A 靠墙，B 被完整推开
            return {
                displaceA: 0,
                displaceB: aIsLeft ? amount : -amount,
            };
        }
        if (isBInCorner && !isAInCorner) {
            // B 靠墙，A 被完整推开
            return {
                displaceA: aIsLeft ? -amount : amount,
                displaceB: 0,
            };
        }

        // 双方等量互推
        const half = amount / 2;
        return {
            displaceA: aIsLeft ? -half : half,
            displaceB: aIsLeft ? half : -half,
        };
    }
}
