/**
 * SafeAreaAdapter.ts - 安全区适配工具
 * 处理刘海屏/挖孔屏 + 抖音胶囊按钮避让
 */

export interface SafeAreaInfo {
    /** 安全区边界（像素，相对屏幕） */
    left: number;
    right: number;
    top: number;
    bottom: number;
    /** 屏幕实际尺寸 */
    screenWidth: number;
    screenHeight: number;
}

export interface CapsuleInfo {
    /** 胶囊按钮位置 */
    left: number;
    top: number;
    width: number;
    height: number;
    right: number;
    bottom: number;
}

export class SafeAreaAdapter {
    private _safeArea: SafeAreaInfo = {
        left: 0, right: 1280, top: 0, bottom: 720,
        screenWidth: 1280, screenHeight: 720,
    };
    private _capsule: CapsuleInfo | null = null;
    private _capsuleMargin: number = 8; // 胶囊安全边距

    get safeArea(): SafeAreaInfo { return this._safeArea; }
    get capsule(): CapsuleInfo | null { return this._capsule; }

    /**
     * 初始化（从抖音API获取数据）
     * 调用 tt.getSystemInfoSync() 和 tt.getMenuButtonBoundingClientRect()
     */
    init(systemInfo: any, menuButtonRect?: any): void {
        if (systemInfo && systemInfo.safeArea) {
            const sa = systemInfo.safeArea;
            this._safeArea = {
                left: sa.left || 0,
                right: sa.right || systemInfo.screenWidth || 1280,
                top: sa.top || 0,
                bottom: sa.bottom || systemInfo.screenHeight || 720,
                screenWidth: systemInfo.screenWidth || 1280,
                screenHeight: systemInfo.screenHeight || 720,
            };
        }

        if (menuButtonRect) {
            this._capsule = {
                left: menuButtonRect.left,
                top: menuButtonRect.top,
                width: menuButtonRect.width,
                height: menuButtonRect.height,
                right: menuButtonRect.right || (menuButtonRect.left + menuButtonRect.width),
                bottom: menuButtonRect.bottom || (menuButtonRect.top + menuButtonRect.height),
            };
        }
    }

    /** P2血条右端最大X（不超过胶囊左边界 - 16px） */
    getP2BarMaxRight(): number {
        if (this._capsule) {
            return this._capsule.left - 16;
        }
        return this._safeArea.right - 8;
    }

    /** 暂停按钮位置（左上角，与胶囊对称） */
    getPauseButtonPosition(): { x: number; y: number } {
        if (this._capsule) {
            return {
                x: this._safeArea.left + 8,
                y: this._capsule.top,
            };
        }
        return { x: this._safeArea.left + 8, y: this._safeArea.top + 8 };
    }

    /** 虚拟摇杆中心位置 */
    getJoystickCenter(): { x: number; y: number } {
        return {
            x: this._safeArea.left + 90,
            y: this._safeArea.bottom - 90,
        };
    }

    /** 技能按钮区域右边界 */
    getButtonAreaRight(): number {
        return this._safeArea.right - 20;
    }

    /** 技能按钮区域底边界 */
    getButtonAreaBottom(): number {
        return this._safeArea.bottom - 20;
    }
}
