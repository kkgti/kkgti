/**
 * SettingsUI.ts - 设置页面数据层
 * BGM/SFX 音量、震动开关、操作说明、隐私政策等
 */

export interface SettingsData {
    bgmVolume: number;       // 0-1
    sfxVolume: number;       // 0-1
    vibrationEnabled: boolean;
}

export interface SettingsAction {
    id: string;
    label: string;
}

/** 设置页面的操作按钮 */
export const SETTINGS_ACTIONS: SettingsAction[] = [
    { id: 'controls', label: '操作说明' },
    { id: 'reset_tutorial', label: '重置教学' },
    { id: 'privacy', label: '隐私政策' },
    { id: 'terms', label: '用户协议' },
    { id: 'support', label: '联系客服' },
    { id: 'about', label: '关于' },
];

export class SettingsUI {
    private _data: SettingsData;

    /** 值变更回调 */
    onBGMVolumeChange: ((vol: number) => void) | null = null;
    onSFXVolumeChange: ((vol: number) => void) | null = null;
    onVibrationChange: ((enabled: boolean) => void) | null = null;
    onActionTap: ((actionId: string) => void) | null = null;

    constructor(initial: SettingsData) {
        this._data = { ...initial };
    }

    getData(): SettingsData {
        return { ...this._data };
    }

    setBGMVolume(vol: number): void {
        this._data.bgmVolume = Math.max(0, Math.min(1, vol));
        if (this.onBGMVolumeChange) this.onBGMVolumeChange(this._data.bgmVolume);
    }

    setSFXVolume(vol: number): void {
        this._data.sfxVolume = Math.max(0, Math.min(1, vol));
        if (this.onSFXVolumeChange) this.onSFXVolumeChange(this._data.sfxVolume);
    }

    setVibration(enabled: boolean): void {
        this._data.vibrationEnabled = enabled;
        if (this.onVibrationChange) this.onVibrationChange(enabled);
    }

    /** 操作按钮点击 */
    tapAction(actionId: string): void {
        if (this.onActionTap) this.onActionTap(actionId);
    }
}
