/**
 * VirtualJoystick.ts - 虚拟摇杆
 * 左侧120px大圆，支持8方向输入
 * 输出归一化方向 (-1~1)
 */

export class VirtualJoystick {
    /** 摇杆中心位置（屏幕坐标） */
    centerX: number = 0;
    centerY: number = 0;
    /** 摇杆半径 */
    radius: number = 60;
    /** 当前偏移（归一化 -1~1） */
    outputX: number = 0;
    outputY: number = 0;
    /** 是否正在触摸 */
    active: boolean = false;

    private _touchId: number = -1;
    private _deadzone: number = 0.2;

    constructor(centerX: number, centerY: number, radius: number = 60) {
        this.centerX = centerX;
        this.centerY = centerY;
        this.radius = radius;
    }

    /** 触摸开始 */
    onTouchStart(touchId: number, x: number, y: number): boolean {
        // 检查是否在摇杆区域内（扩大触摸区域1.5倍方便操作）
        const dx = x - this.centerX;
        const dy = y - this.centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist <= this.radius * 1.5) {
            this._touchId = touchId;
            this.active = true;
            this._updateOutput(x, y);
            return true;
        }
        return false;
    }

    /** 触摸移动 */
    onTouchMove(touchId: number, x: number, y: number): void {
        if (touchId !== this._touchId) return;
        this._updateOutput(x, y);
    }

    /** 触摸结束 */
    onTouchEnd(touchId: number): void {
        if (touchId !== this._touchId) return;
        this._touchId = -1;
        this.active = false;
        this.outputX = 0;
        this.outputY = 0;
    }

    /** 获取离散化方向（用于格斗游戏输入） */
    getDiscreteDirection(): { x: number; y: number } {
        return {
            x: Math.abs(this.outputX) > this._deadzone ? Math.sign(this.outputX) : 0,
            y: Math.abs(this.outputY) > this._deadzone ? Math.sign(this.outputY) : 0,
        };
    }

    private _updateOutput(touchX: number, touchY: number): void {
        let dx = touchX - this.centerX;
        let dy = touchY - this.centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // 钳制到半径内
        if (dist > this.radius) {
            dx = (dx / dist) * this.radius;
            dy = (dy / dist) * this.radius;
        }

        // 归一化输出
        this.outputX = dx / this.radius;
        this.outputY = dy / this.radius;
    }
}
