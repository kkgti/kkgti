/**
 * PlayerController.ts - 玩家输入控制器
 * 从虚拟摇杆和按钮读取输入，转换为 InputState
 */

import { IInputProvider } from './Fighter';
import { IFighter, InputState } from './states/FighterStateTypes';

export class PlayerController implements IInputProvider {
    // 虚拟摇杆输入（由 UI 层更新）
    joystickX: number = 0;   // -1 ~ 1
    joystickY: number = 0;   // -1 ~ 1

    // 按钮输入（由 UI 层更新，按下当帧为 true）
    btnJump: boolean = false;
    btnLight: boolean = false;
    btnHeavy: boolean = false;
    btnSpecial: boolean = false;
    btnThrow: boolean = false;
    btnDash: boolean = false;

    // 方向死区
    private static readonly DEADZONE = 0.3;

    getInput(fighter: IFighter): InputState {
        const dz = PlayerController.DEADZONE;

        let moveX = 0;
        let moveY = 0;

        if (this.joystickX < -dz) moveX = -1;
        else if (this.joystickX > dz) moveX = 1;

        if (this.joystickY > dz) moveY = 1;    // 上 = 跳跃
        else if (this.joystickY < -dz) moveY = -1;  // 下

        const state: InputState = {
            moveX,
            moveY,
            jump: this.btnJump,
            light: this.btnLight,
            heavy: this.btnHeavy,
            special: this.btnSpecial,
            throw: this.btnThrow,
            dash: this.btnDash,
        };

        // 消费按钮输入（确保只触发一帧）
        this.btnJump = false;
        this.btnLight = false;
        this.btnHeavy = false;
        this.btnSpecial = false;
        this.btnThrow = false;
        this.btnDash = false;

        return state;
    }
}
