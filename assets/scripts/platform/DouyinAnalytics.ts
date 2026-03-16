/**
 * DouyinAnalytics.ts - 数据埋点
 * 通过 tt.reportAnalytics 上报事件
 */

declare const tt: any;

export class DouyinAnalytics {
    /** 上报事件 */
    static report(eventName: string, data: Record<string, any>): void {
        try {
            tt.reportAnalytics(eventName, data);
        } catch (e) {
            // 非抖音环境
            console.log(`[Analytics] ${eventName}`, data);
        }
    }

    // ---- 预定义事件 ----

    static gameStart(mode: string, difficulty: string): void {
        this.report('game_start', { mode, difficulty });
    }

    static roundEnd(result: string, duration: number, comboMax: number, damageTotal: number): void {
        this.report('round_end', { result, duration, combo_max: comboMax, damage_total: damageTotal });
    }

    static fightEnd(result: string, rounds: number, totalDuration: number): void {
        this.report('fight_end', { result, rounds, total_duration: totalDuration });
    }

    static tutorialStep(step: number, completed: boolean, skip: boolean): void {
        this.report('tutorial_step', { step, completed, skip });
    }

    static adWatch(type: string, completed: boolean, reward: string): void {
        this.report('ad_watch', { type, completed, reward });
    }

    static sessionDuration(duration: number, fightsPlayed: number): void {
        this.report('session_duration', { duration, fights_played: fightsPlayed });
    }
}
