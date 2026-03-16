/**
 * AABB.ts - 轴对齐包围盒碰撞检测
 * 不使用物理引擎，自写矩形碰撞 — 格斗游戏需要逐帧精确控制判定
 * 用于 HitBox（攻击判定）、HurtBox（受击判定）、PushBox（推挤碰撞）
 */

export class AABB {
    /** 中心 X */
    x: number;
    /** 中心 Y */
    y: number;
    /** 宽度 */
    width: number;
    /** 高度 */
    height: number;

    constructor(x: number = 0, y: number = 0, width: number = 0, height: number = 0) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    // ---- 边界访问器 ----

    get left(): number { return this.x - this.width / 2; }
    get right(): number { return this.x + this.width / 2; }
    get top(): number { return this.y + this.height / 2; }
    get bottom(): number { return this.y - this.height / 2; }
    get centerX(): number { return this.x; }
    get centerY(): number { return this.y; }

    // ---- 碰撞检测 ----

    /** 检测两个 AABB 是否重叠 */
    overlaps(other: AABB): boolean {
        return this.left < other.right &&
               this.right > other.left &&
               this.bottom < other.top &&
               this.top > other.bottom;
    }

    /** 获取重叠量（用于推箱子解算），无重叠返回 null */
    getOverlap(other: AABB): { x: number; y: number } | null {
        const overlapX = Math.min(this.right, other.right) - Math.max(this.left, other.left);
        const overlapY = Math.min(this.top, other.top) - Math.max(this.bottom, other.bottom);

        if (overlapX <= 0 || overlapY <= 0) return null;
        return { x: overlapX, y: overlapY };
    }

    /** 点包含检测 */
    contains(px: number, py: number): boolean {
        return px >= this.left && px <= this.right &&
               py >= this.bottom && py <= this.top;
    }

    // ---- 工具方法 ----

    set(x: number, y: number, width: number, height: number): void {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    reset(): void {
        this.x = 0;
        this.y = 0;
        this.width = 0;
        this.height = 0;
    }

    clone(): AABB {
        return new AABB(this.x, this.y, this.width, this.height);
    }

    copyFrom(other: AABB): void {
        this.x = other.x;
        this.y = other.y;
        this.width = other.width;
        this.height = other.height;
    }

    /** 从最小/最大坐标创建 */
    static fromMinMax(minX: number, minY: number, maxX: number, maxY: number): AABB {
        const w = maxX - minX;
        const h = maxY - minY;
        return new AABB(minX + w / 2, minY + h / 2, w, h);
    }
}
