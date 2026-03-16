/**
 * FightHUD.ts - 对战 HUD 数据层
 * 管理 HP条/能量条/架势槽/倒计时/连击/回合标记 的数据
 * 渲染由 Cocos UI 节点根据这些数据更新
 *
 * 布局注意: 右上角胶囊按钮安全区避让
 */

export interface HUDData {
    // P1 (玩家)
    p1HP: number;           // 0~1
    p1MaxHP: number;
    p1Energy: number;       // 0~1 归一化
    p1MaxEnergy: number;    // 最大能量值
    p1EnergyBars: number;   // 0/1/2
    p1Guard: number;        // 0~1
    p1GuardBroken: boolean;

    // P2 (AI)
    p2HP: number;
    p2MaxHP: number;
    p2Energy: number;       // 0~1 归一化
    p2MaxEnergy: number;    // 最大能量值
    p2EnergyBars: number;
    p2Guard: number;
    p2GuardBroken: boolean;

    // 回合
    roundTimer: number;       // 秒
    currentRound: number;     // 1/2/3
    p1Wins: number;           // 0/1/2
    p2Wins: number;

    // 连击
    comboCount: number;
    comboDamage: number;
    comboSide: 'p1' | 'p2' | null;  // 谁在打连招

    // 状态
    showRoundBanner: boolean;
    roundBannerText: string;   // "ROUND 1" / "FIGHT!" / "K.O." / "YOU WIN"
    isPaused: boolean;
}

export class FightHUD {
    private _data: HUDData = this._createDefault();

    /** 当前 HUD 数据（供渲染层读取） */
    get data(): Readonly<HUDData> {
        return this._data;
    }

    /** 更新 P1 数据 */
    updateP1(hp: number, maxHP: number, energy: number, maxEnergy: number, guard: number, guardBroken: boolean): void {
        this._data.p1HP = hp / maxHP;
        this._data.p1MaxHP = maxHP;
        this._data.p1Energy = maxEnergy > 0 ? energy / maxEnergy : 0;
        this._data.p1MaxEnergy = maxEnergy;
        this._data.p1EnergyBars = maxEnergy >= 100 ? Math.floor(energy / 50) : 0;
        this._data.p1Guard = guard;
        this._data.p1GuardBroken = guardBroken;
    }

    /** 更新 P2 数据 */
    updateP2(hp: number, maxHP: number, energy: number, maxEnergy: number, guard: number, guardBroken: boolean): void {
        this._data.p2HP = hp / maxHP;
        this._data.p2MaxHP = maxHP;
        this._data.p2Energy = maxEnergy > 0 ? energy / maxEnergy : 0;
        this._data.p2MaxEnergy = maxEnergy;
        this._data.p2EnergyBars = maxEnergy >= 100 ? Math.floor(energy / 50) : 0;
        this._data.p2Guard = guard;
        this._data.p2GuardBroken = guardBroken;
    }

    /** 更新回合信息 */
    updateRound(timer: number, round: number, p1Wins: number, p2Wins: number): void {
        this._data.roundTimer = timer;
        this._data.currentRound = round;
        this._data.p1Wins = p1Wins;
        this._data.p2Wins = p2Wins;
    }

    /** 更新连击 */
    updateCombo(count: number, damage: number, side: 'p1' | 'p2' | null): void {
        this._data.comboCount = count;
        this._data.comboDamage = damage;
        this._data.comboSide = side;
    }

    /** 显示横幅文字 */
    showBanner(text: string): void {
        this._data.showRoundBanner = true;
        this._data.roundBannerText = text;
    }

    hideBanner(): void {
        this._data.showRoundBanner = false;
    }

    setPaused(paused: boolean): void {
        this._data.isPaused = paused;
    }

    reset(): void {
        this._data = this._createDefault();
    }

    private _createDefault(): HUDData {
        return {
            p1HP: 1, p1MaxHP: 200, p1Energy: 0, p1MaxEnergy: 100, p1EnergyBars: 0, p1Guard: 1, p1GuardBroken: false,
            p2HP: 1, p2MaxHP: 200, p2Energy: 0, p2MaxEnergy: 100, p2EnergyBars: 0, p2Guard: 1, p2GuardBroken: false,
            roundTimer: 60, currentRound: 1, p1Wins: 0, p2Wins: 0,
            comboCount: 0, comboDamage: 0, comboSide: null,
            showRoundBanner: false, roundBannerText: '',
            isPaused: false,
        };
    }
}
