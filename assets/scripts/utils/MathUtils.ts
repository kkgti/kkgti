/**
 * MathUtils.ts - 格斗游戏数学工具函数
 */

/** 线性插值 */
export function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

/** 钳制值到范围 */
export function clamp(value: number, min: number, max: number): number {
    return value < min ? min : value > max ? max : value;
}

/** 向目标值逐步逼近（用于速度衰减等） */
export function approach(current: number, target: number, step: number): number {
    if (current < target) {
        return Math.min(current + step, target);
    } else {
        return Math.max(current - step, target);
    }
}

/** 角度转方向向量（击退方向计算，负角度 = 向上） */
export function angleToDirection(angleDegrees: number): { x: number; y: number } {
    const rad = degToRad(angleDegrees);
    return {
        x: Math.cos(rad),
        y: Math.sin(rad),
    };
}

/** 角度转弧度 */
export function degToRad(deg: number): number {
    return deg * (Math.PI / 180);
}

/** 弧度转角度 */
export function radToDeg(rad: number): number {
    return rad * (180 / Math.PI);
}

/** 符号函数 */
export function sign(value: number): number {
    if (value > 0) return 1;
    if (value < 0) return -1;
    return 0;
}

/** 随机浮点数 [min, max) */
export function randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
}

/** 随机整数 [min, max] */
export function randomInt(min: number, max: number): number {
    return Math.floor(min + Math.random() * (max - min + 1));
}

/** 反向插值：给定值在 [a,b] 中的位置 */
export function inverseLerp(a: number, b: number, value: number): number {
    if (a === b) return 0;
    return clamp((value - a) / (b - a), 0, 1);
}

/** 重映射：将值从一个范围映射到另一个范围 */
export function remap(inMin: number, inMax: number, outMin: number, outMax: number, value: number): number {
    const t = inverseLerp(inMin, inMax, value);
    return lerp(outMin, outMax, t);
}
