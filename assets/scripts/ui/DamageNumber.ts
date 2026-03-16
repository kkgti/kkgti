/**
 * DamageNumber.ts - 伤害数字弹出系统
 * 命中时在命中点弹出伤害数字，渐隐上浮
 */

export type DamageType = 'normal' | 'throw' | 'counter';

export interface DamageNumberData {
    value: number;
    x: number;
    y: number;
    type: DamageType;
    life: number;
    maxLife: number;
    velocityY: number;
    scale: number;
    alpha: number;
}

const TYPE_CONFIG: Record<DamageType, { color: string; baseScale: number }> = {
    normal:  { color: 'yellow',     baseScale: 1.0 },
    throw:   { color: 'purple',     baseScale: 1.0 },
    counter: { color: 'orangered',  baseScale: 1.2 },
};

export class DamageNumberSystem {
    private numbers: DamageNumberData[] = [];
    private static readonly MAX_NUMBERS = 20;
    private static readonly LIFE_SPAN = 0.8;  // 秒
    private static readonly FLOAT_SPEED = -80; // 上浮速度

    /** 生成伤害数字 */
    spawn(value: number, x: number, y: number, type: DamageType = 'normal'): void {
        if (this.numbers.length >= DamageNumberSystem.MAX_NUMBERS) {
            this.numbers.shift();
        }

        const config = TYPE_CONFIG[type];
        this.numbers.push({
            value,
            x: x + (Math.random() - 0.5) * 20, // 轻微随机偏移
            y,
            type,
            life: DamageNumberSystem.LIFE_SPAN,
            maxLife: DamageNumberSystem.LIFE_SPAN,
            velocityY: DamageNumberSystem.FLOAT_SPEED,
            scale: config.baseScale,
            alpha: 1.0,
        });
    }

    /** 每帧更新 */
    update(dt: number): void {
        for (let i = this.numbers.length - 1; i >= 0; i--) {
            const n = this.numbers[i];
            n.y += n.velocityY * dt;
            n.velocityY *= 0.95; // 减速
            n.life -= dt;
            n.alpha = Math.max(0, n.life / n.maxLife);

            // 放大后缩回
            const progress = 1 - (n.life / n.maxLife);
            if (progress < 0.15) {
                n.scale = TYPE_CONFIG[n.type].baseScale * (1 + progress * 2);
            } else {
                n.scale = TYPE_CONFIG[n.type].baseScale;
            }

            if (n.life <= 0) {
                this.numbers.splice(i, 1);
            }
        }
    }

    /** 获取所有活跃伤害数字（供渲染层读取） */
    getNumbers(): ReadonlyArray<DamageNumberData> {
        return this.numbers;
    }

    clear(): void {
        this.numbers.length = 0;
    }
}
