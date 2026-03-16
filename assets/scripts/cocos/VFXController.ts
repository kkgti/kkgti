/**
 * VFXController.ts - 视觉特效 Cocos 组件
 * 打击特效粒子 + 震屏 + 浮动伤害数字
 */

import { _decorator, Component, Node, Label, Vec3, tween, Color, UIOpacity } from 'cc';
const { ccclass, property } = _decorator;

import { EventBus, GameEvents } from '../core/EventBus';
import { HitEffectSystem, HitEffectType } from '../vfx/HitEffect';
import { DamageNumberSystem, DamageType } from '../ui/DamageNumber';

@ccclass('VFXController')
export class VFXController extends Component {
    @property(Node) effectLayer: Node = null!;
    @property(Node) damageLayer: Node = null!;

    private _hitEffect: HitEffectSystem = new HitEffectSystem();
    private _damageNumber: DamageNumberSystem = new DamageNumberSystem();

    onLoad(): void {
        this._bindEvents();
    }

    onDestroy(): void {
        EventBus.instance.clearEvent(GameEvents.HIT);
        EventBus.instance.clearEvent(GameEvents.BLOCK);
        EventBus.instance.clearEvent(GameEvents.GUARD_BREAK);
    }

    private _bindEvents(): void {
        const bus = EventBus.instance;

        bus.on(GameEvents.HIT, (data: any) => {
            const pos = data.defender.position;
            let effectType: HitEffectType = 'light';
            if (data.attackConfig.damage >= 40) effectType = 'super';
            else if (data.attackConfig.damage >= 25) effectType = 'ex';
            else if (data.attackConfig.damage >= 18) effectType = 'heavy';

            this._spawnHitEffect(pos.x, pos.y + 40, effectType);
            this._spawnDamageNumber(pos.x, pos.y + 60, data.damage, 'normal');

            if (data.isCounterHit) {
                this._spawnBannerText(pos.x, pos.y + 80, 'COUNTER!', new Color(255, 200, 0));
            }
        });

        bus.on(GameEvents.BLOCK, (data: any) => {
            const pos = data.defender.position;
            this._spawnHitEffect(pos.x, pos.y + 40, 'block');
        });

        bus.on(GameEvents.GUARD_BREAK, (data: any) => {
            const pos = data.position || { x: 640, y: 200 };
            this._spawnHitEffect(pos.x, pos.y + 40, 'guard_break');
            this._spawnBannerText(pos.x, pos.y + 80, 'GUARD BREAK!', new Color(255, 50, 50));
        });
    }

    private _spawnHitEffect(x: number, y: number, _type: HitEffectType): void {
        if (!this.effectLayer) return;
        const node = new Node('HitFX');
        this.effectLayer.addChild(node);
        node.setPosition(x, y, 0);
        node.setScale(0.1, 0.1, 1);

        tween(node)
            .to(0.08, { scale: new Vec3(1.5, 1.5, 1) })
            .to(0.12, { scale: new Vec3(0, 0, 1) })
            .call(() => node.destroy())
            .start();
    }

    private _spawnDamageNumber(x: number, y: number, damage: number, _type: DamageType): void {
        if (!this.damageLayer) return;

        const node = new Node('DmgNum');
        const label = node.addComponent(Label);
        const opacity = node.addComponent(UIOpacity);
        label.string = String(damage);
        label.fontSize = 28;
        label.color = damage >= 30 ? new Color(255, 80, 20) : new Color(255, 255, 100);

        this.damageLayer.addChild(node);
        node.setPosition(x + (Math.random() - 0.5) * 30, y, 0);

        tween(node)
            .to(0.15, { scale: new Vec3(1.3, 1.3, 1) })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .start();

        tween(node)
            .to(0.6, { position: new Vec3(node.position.x, y + 60, 0) })
            .start();

        tween(opacity)
            .delay(0.4)
            .to(0.4, { opacity: 0 })
            .call(() => node.destroy())
            .start();
    }

    private _spawnBannerText(x: number, y: number, text: string, color: Color): void {
        if (!this.damageLayer) return;

        const node = new Node('Banner');
        const label = node.addComponent(Label);
        const opacity = node.addComponent(UIOpacity);
        label.string = text;
        label.fontSize = 22;
        label.color = color;

        this.damageLayer.addChild(node);
        node.setPosition(x, y, 0);
        node.setScale(0.5, 0.5, 1);

        tween(node)
            .to(0.1, { scale: new Vec3(1.2, 1.2, 1) })
            .to(0.08, { scale: new Vec3(1, 1, 1) })
            .delay(0.5)
            .start();

        tween(opacity)
            .delay(0.5)
            .to(0.3, { opacity: 0 })
            .call(() => node.destroy())
            .start();
    }
}
