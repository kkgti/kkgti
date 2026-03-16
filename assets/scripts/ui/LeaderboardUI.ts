/**
 * LeaderboardUI.ts - 排行榜界面数据层
 * 好友排行：段位 + 最高连胜 + 总胜场
 */

import { LeaderboardEntry } from '../platform/DouyinLeaderboard';

export enum LeaderboardTab {
    TOTAL_WINS = 'totalWins',
    BEST_STREAK = 'bestWinStreak',
    BEST_COMBO = 'bestCombo',
}

export class LeaderboardUI {
    private _currentTab: LeaderboardTab = LeaderboardTab.TOTAL_WINS;
    private _entries: LeaderboardEntry[] = [];
    private _loading: boolean = false;
    private _myRank: number = 0;

    onRefresh: ((tab: LeaderboardTab) => void) | null = null;

    get currentTab(): LeaderboardTab { return this._currentTab; }
    get entries(): readonly LeaderboardEntry[] { return this._entries; }
    get loading(): boolean { return this._loading; }
    get myRank(): number { return this._myRank; }

    setTab(tab: LeaderboardTab): void {
        this._currentTab = tab;
        if (this.onRefresh) this.onRefresh(tab);
    }

    setLoading(loading: boolean): void {
        this._loading = loading;
    }

    setEntries(entries: LeaderboardEntry[], myOpenId?: string): void {
        this._entries = entries;
        this._loading = false;

        // 查找自己的排名
        if (myOpenId) {
            const myEntry = entries.find((e: any) => e.openId === myOpenId);
            this._myRank = myEntry ? myEntry.rank : 0;
        }
    }

    /** 排行榜标签名称 */
    static getTabLabel(tab: LeaderboardTab): string {
        switch (tab) {
            case LeaderboardTab.TOTAL_WINS: return '总胜场';
            case LeaderboardTab.BEST_STREAK: return '最高连胜';
            case LeaderboardTab.BEST_COMBO: return '最高连击';
        }
    }
}
