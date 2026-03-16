/**
 * PauseMenu.ts - 暂停菜单逻辑
 * 选项: 继续对战 / 重新开始 / 操作说明 / 设置 / 退出到主菜单
 */

export enum PauseAction {
    RESUME = 0,
    RESTART = 1,
    CONTROLS = 2,
    SETTINGS = 3,
    QUIT = 4,
}

export class PauseMenu {
    private _visible: boolean = false;
    private _selectedIndex: number = 0;
    private _confirmQuit: boolean = false; // 退出确认框

    /** 菜单选项 */
    readonly options: { action: PauseAction; label: string }[] = [
        { action: PauseAction.RESUME,   label: '继续对战' },
        { action: PauseAction.RESTART,  label: '重新开始' },
        { action: PauseAction.CONTROLS, label: '操作说明' },
        { action: PauseAction.SETTINGS, label: '设置' },
        { action: PauseAction.QUIT,     label: '退出到主菜单' },
    ];

    /** 回调 */
    onAction: ((action: PauseAction) => void) | null = null;

    get visible(): boolean { return this._visible; }
    get selectedIndex(): number { return this._selectedIndex; }
    get showConfirmQuit(): boolean { return this._confirmQuit; }

    show(): void {
        this._visible = true;
        this._selectedIndex = 0;
        this._confirmQuit = false;
    }

    hide(): void {
        this._visible = false;
        this._confirmQuit = false;
    }

    /** 选择选项 */
    select(index: number): void {
        const option = this.options[index];
        if (!option) return;

        if (option.action === PauseAction.QUIT) {
            if (!this._confirmQuit) {
                // 弹出确认框
                this._confirmQuit = true;
                return;
            }
        }

        this._confirmQuit = false;
        if (this.onAction) {
            this.onAction(option.action);
        }
    }

    /** 取消退出确认 */
    cancelQuit(): void {
        this._confirmQuit = false;
    }
}
