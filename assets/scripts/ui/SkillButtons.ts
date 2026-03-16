/**
 * SkillButtons.ts - 技能按钮组
 * 右侧5个按钮: 轻击(64px) / 重击(64px) / 特殊(64px) / 投技(52px) / 冲刺(52px)
 * 检测按下当帧触发，不做持续检测
 */

export interface ButtonConfig {
    id: string;
    x: number;
    y: number;
    radius: number;
}

export interface ButtonState {
    light: boolean;
    heavy: boolean;
    special: boolean;
    throw: boolean;
    dash: boolean;
}

export class SkillButtons {
    private _buttons: ButtonConfig[] = [];
    private _pressed: Set<string> = new Set();
    private _justPressed: Set<string> = new Set(); // 当帧新按下
    private _touchMap: Map<number, string> = new Map(); // touchId → buttonId

    /** 注册按钮 */
    addButton(config: ButtonConfig): void {
        this._buttons.push(config);
    }

    /** 初始化默认布局（基于安全区） */
    initDefaultLayout(safeRight: number, safeBottom: number): void {
        const gap = 12;
        const bigR = 32;  // 64px 直径
        const smallR = 26; // 52px 直径

        // 三个大按钮（轻/重/特）— 上排
        const row1Y = safeBottom - 100;
        this.addButton({ id: 'light',   x: safeRight - 200, y: row1Y, radius: bigR });
        this.addButton({ id: 'heavy',   x: safeRight - 128, y: row1Y, radius: bigR });
        this.addButton({ id: 'special', x: safeRight - 56,  y: row1Y, radius: bigR });

        // 两个小按钮（投/冲）— 下排
        const row2Y = safeBottom - 40;
        this.addButton({ id: 'throw', x: safeRight - 164, y: row2Y, radius: smallR });
        this.addButton({ id: 'dash',  x: safeRight - 92,  y: row2Y, radius: smallR });
    }

    /** 触摸开始 */
    onTouchStart(touchId: number, x: number, y: number): boolean {
        for (const btn of this._buttons) {
            const dx = x - btn.x;
            const dy = y - btn.y;
            if (dx * dx + dy * dy <= btn.radius * btn.radius * 1.3) { // 30% 容差
                this._touchMap.set(touchId, btn.id);
                this._pressed.add(btn.id);
                this._justPressed.add(btn.id);
                return true;
            }
        }
        return false;
    }

    /** 触摸结束 */
    onTouchEnd(touchId: number): void {
        const btnId = this._touchMap.get(touchId);
        if (btnId) {
            this._pressed.delete(btnId);
            this._touchMap.delete(touchId);
        }
    }

    /** 获取当帧按钮状态（消费 justPressed） */
    consumeInput(): ButtonState {
        const state: ButtonState = {
            light: this._justPressed.has('light'),
            heavy: this._justPressed.has('heavy'),
            special: this._justPressed.has('special'),
            throw: this._justPressed.has('throw'),
            dash: this._justPressed.has('dash'),
        };
        this._justPressed.clear();
        return state;
    }

    /** 获取按钮列表（供渲染层绘制） */
    getButtons(): ReadonlyArray<ButtonConfig> {
        return this._buttons;
    }

    /** 某个按钮是否持续按住 */
    isHeld(id: string): boolean {
        return this._pressed.has(id);
    }
}
