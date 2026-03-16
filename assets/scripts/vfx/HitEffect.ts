/**
 * HitEffect.ts - 打击特效生成系统
 * 命中时在命中点生成火花/闪光等粒子效果
 * 轻量实现：每次最多30个粒子
 */

export type HitEffectType = 'light' | 'heavy' | 'ex' | 'super' | 'block' | 'guard_break' | 'throw';

export interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;      // 剩余生命（秒）
    maxLife: number;
    size: number;
    color: string;      // 颜色标识（供渲染层使用）
    alpha: number;
}

interface EffectDef {
    particleCount: number;
    speed: number;
    life: number;
    size: number;
    color: string;
}

const EFFECT_DEFS: Record<HitEffectType, EffectDef> = {
    light:       { particleCount: 6,  speed: 200, life: 0.2, size: 4,  color: 'yellow' },
    heavy:       { particleCount: 10, speed: 280, life: 0.25, size: 6,  color: 'yellow' },
    ex:          { particleCount: 15, speed: 320, life: 0.3, size: 5,  color: 'blue' },
    super:       { particleCount: 25, speed: 400, life: 0.35, size: 8,  color: 'gold' },
    block:       { particleCount: 8,  speed: 150, life: 0.15, size: 3,  color: 'cyan' },
    guard_break: { particleCount: 12, speed: 250, life: 0.3, size: 6,  color: 'red' },
    throw:       { particleCount: 8,  speed: 180, life: 0.2, size: 5,  color: 'purple' },
};

export class HitEffectSystem {
    private particles: Particle[] = [];
    private static readonly MAX_PARTICLES = 60; // 全局粒子上限

    /** 在指定位置生成打击特效 */
    spawn(type: HitEffectType, x: number, y: number): void {
        const def = EFFECT_DEFS[type];

        for (let i = 0; i < def.particleCount; i++) {
            // 粒子上限控制
            if (this.particles.length >= HitEffectSystem.MAX_PARTICLES) {
                // 淘汰最老的粒子
                this.particles.shift();
            }

            const angle = Math.random() * Math.PI * 2;
            const speed = def.speed * (0.5 + Math.random() * 0.5);

            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: def.life * (0.7 + Math.random() * 0.3),
                maxLife: def.life,
                size: def.size * (0.8 + Math.random() * 0.4),
                color: def.color,
                alpha: 1.0,
            });
        }
    }

    /** 每帧更新所有粒子 */
    update(dt: number): void {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            p.alpha = Math.max(0, p.life / p.maxLife);

            // 速度衰减
            p.vx *= 0.92;
            p.vy *= 0.92;

            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    /** 获取当前所有活跃粒子（供渲染层读取） */
    getParticles(): ReadonlyArray<Particle> {
        return this.particles;
    }

    clear(): void {
        this.particles.length = 0;
    }
}
