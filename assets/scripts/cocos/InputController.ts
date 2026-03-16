/**
 * InputController.ts - 触摸输入 Cocos 组件
 * 管理多点触控，驱动 VirtualJoystick + SkillButtons
 */

import { _decorator, Component, EventTouch, input, Input, Node } from 'cc';
const { ccclass, property } = _decorator;

import { VirtualJoystick } from '../ui/VirtualJoystick';
import { SkillButtons } from '../ui/SkillButtons';

@ccclass('InputController')
export class InputController extends Component {
    @property(Node) joystickArea: Node = null!;
    @property(Node) buttonArea: Node = null!;

    // 摇杆默认位于左半屏中心偏下
    private _joystick: VirtualJoystick = new VirtualJoystick(200, 200, 60);
    private _buttons: SkillButtons = new SkillButtons();

    get joystick(): VirtualJoystick { return this._joystick; }
    get buttons(): SkillButtons { return this._buttons; }

    onLoad(): void {
        // 初始化技能按钮默认布局 (1280×720 设计分辨率)
        this._buttons.initDefaultLayout(1280, 720);

        input.on(Input.EventType.TOUCH_START, this._onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this._onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this._onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this._onTouchEnd, this);
    }

    onDestroy(): void {
        input.off(Input.EventType.TOUCH_START, this._onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this._onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this._onTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this._onTouchEnd, this);
    }

    private _onTouchStart(event: EventTouch): void {
        const touches = event.getAllTouches();
        for (const touch of touches) {
            const loc = touch.getLocation();
            const id = touch.getID();

            // 左半屏 → 摇杆
            if (loc.x < 640) {
                this._joystick.onTouchStart(id, loc.x, loc.y);
            } else {
                // 右半屏 → 技能按钮
                this._buttons.onTouchStart(id, loc.x, loc.y);
            }
        }
    }

    private _onTouchMove(event: EventTouch): void {
        const touch = event.touch!;
        const loc = touch.getLocation();
        const id = touch.getID();
        this._joystick.onTouchMove(id, loc.x, loc.y);
        // SkillButtons 没有 onTouchMove（按钮不需要拖拽跟踪）
    }

    private _onTouchEnd(event: EventTouch): void {
        const touch = event.touch!;
        const id = touch.getID();
        this._joystick.onTouchEnd(id);
        this._buttons.onTouchEnd(id);
    }
}
