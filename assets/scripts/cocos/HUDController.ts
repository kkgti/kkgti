/**
 * HUDController.ts - 对战 HUD Cocos 组件
 * 血条/能量/架势/倒计时/回合/连击/横幅
 */

import { _decorator, Component, Node, Label, ProgressBar, Sprite, Color } from 'cc';
const { ccclass, property } = _decorator;

import { Fighter } from '../fighter/Fighter';
import { FightManager } from '../fight/FightManager';
import { FightHUD, HUDData } from '../ui/FightHUD';

/** 回合指示器颜色常量 */
const ROUND_COLOR_DEFAULT = new Color(180, 180, 180, 255);  // 灰色：未决
const ROUND_COLOR_P1_WIN  = new Color(60, 140, 255, 255);   // 蓝色：P1 赢
const ROUND_COLOR_P2_WIN  = new Color(255, 60, 60, 255);    // 红色：P2 赢
const ROUND_COLOR_DRAW    = new Color(255, 200, 60, 255);    // 黄色：平局
const TIMER_COLOR_NORMAL  = new Color(255, 255, 255, 255);   // 白色：默认计时器颜色

@ccclass('HUDController')
export class HUDController extends Component {
    // P1
    @property(ProgressBar) p1HPBar: ProgressBar = null!;
    @property(ProgressBar) p1EnergyBar: ProgressBar = null!;
    @property(ProgressBar) p1GuardBar: ProgressBar = null!;

    // P2
    @property(ProgressBar) p2HPBar: ProgressBar = null!;
    @property(ProgressBar) p2EnergyBar: ProgressBar = null!;
    @property(ProgressBar) p2GuardBar: ProgressBar = null!;

    // 通用
    @property(Label) timerLabel: Label = null!;
    @property(Label) comboLabel: Label = null!;
    @property(Label) bannerLabel: Label = null!;
    @property(Node) roundIndicators: Node = null!;

    private _hudModel: FightHUD = new FightHUD();
    private _roundDotSprites: Sprite[] = [];
    private _lastResultCount: number = 0;

    onLoad(): void {
        if (this.comboLabel) this.comboLabel.node.active = false;
        if (this.bannerLabel) this.bannerLabel.node.active = false;

        // 缓存回合指示器的 Sprite 组件
        if (this.roundIndicators) {
            for (const child of this.roundIndicators.children) {
                const sp = child.getComponent(Sprite);
                if (sp) {
                    sp.color = ROUND_COLOR_DEFAULT;
                    this._roundDotSprites.push(sp);
                }
            }
        }
    }

    /** 每逻辑帧从对战数据同步 HUD */
    syncFromLogic(p1: Fighter, p2: Fighter, fm: FightManager): void {
        this._hudModel.updateP1(
            p1.health.currentHP, p1.health.maxHP,
            p1.energy.currentEnergy, p1.energy.maxEnergy,
            p1.guard.currentGuard, p1.guard.isBroken,
        );
        this._hudModel.updateP2(
            p2.health.currentHP, p2.health.maxHP,
            p2.energy.currentEnergy, p2.energy.maxEnergy,
            p2.guard.currentGuard, p2.guard.isBroken,
        );
        this._hudModel.updateRound(
            fm.roundTimer, fm.currentRound,
            fm.p1Wins, fm.p2Wins,
        );
        this._hudModel.updateCombo(
            p1.combo.currentCombo,
            p1.combo.totalComboDamage,
            p1.combo.currentCombo > 0 ? 'p1' : null,
        );

        this._refreshUI(this._hudModel.data);
        this._updateRoundIndicators(fm);
    }

    showBanner(text: string, duration: number = 1.5): void {
        if (!this.bannerLabel) return;
        this.bannerLabel.string = text;
        this.bannerLabel.node.active = true;
        this.scheduleOnce(() => {
            this.bannerLabel.node.active = false;
        }, duration);
    }

    private _refreshUI(data: HUDData): void {
        // HP (p1HP/p2HP 已在 FightHUD 中归一化为 0~1)
        if (this.p1HPBar) this.p1HPBar.progress = data.p1HP;
        if (this.p2HPBar) this.p2HPBar.progress = data.p2HP;

        // 能量 (energy 已在 FightHUD 中归一化为 0~1)
        if (this.p1EnergyBar) this.p1EnergyBar.progress = data.p1Energy;
        if (this.p2EnergyBar) this.p2EnergyBar.progress = data.p2Energy;

        // 架势 (guard 是 0~100 范围)
        if (this.p1GuardBar) this.p1GuardBar.progress = data.p1Guard / 100;
        if (this.p2GuardBar) this.p2GuardBar.progress = data.p2Guard / 100;

        // 倒计时
        if (this.timerLabel) {
            this.timerLabel.string = String(Math.ceil(data.roundTimer));
            this.timerLabel.color = data.roundTimer <= 10
                ? ROUND_COLOR_P2_WIN   // 红色警告
                : TIMER_COLOR_NORMAL;
        }

        // 连击
        if (this.comboLabel) {
            if (data.comboCount >= 2) {
                this.comboLabel.node.active = true;
                this.comboLabel.string = `${data.comboCount} HIT\n${data.comboDamage} DMG`;
            } else {
                this.comboLabel.node.active = false;
            }
        }
    }

    /** 根据 FightManager 的回合结果更新指示器颜色 */
    private _updateRoundIndicators(fm: FightManager): void {
        const results = fm.roundResults;
        // 只在结果数量变化时更新，避免每帧开销
        if (results.length === this._lastResultCount) return;
        this._lastResultCount = results.length;

        for (let i = 0; i < this._roundDotSprites.length; i++) {
            const sp = this._roundDotSprites[i];
            if (i < results.length) {
                const w = results[i].winner;
                if (w === 'p1') sp.color = ROUND_COLOR_P1_WIN;
                else if (w === 'p2') sp.color = ROUND_COLOR_P2_WIN;
                else sp.color = ROUND_COLOR_DRAW;
            } else {
                sp.color = ROUND_COLOR_DEFAULT;
            }
        }
    }
}
