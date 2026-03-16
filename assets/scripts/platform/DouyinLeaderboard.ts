/**
 * DouyinLeaderboard.ts - 排行榜
 * 通过 tt.getCloudStorage 实现好友排行
 */

declare const tt: any;

export interface LeaderboardEntry {
    openId: string;
    nickname: string;
    avatarUrl: string;
    score: number;       // 排行分数（总胜场/连胜等）
    rank: number;
}

export class DouyinLeaderboard {
    /** 上报分数到云存储 */
    static setScore(key: string, value: number): void {
        try {
            tt.setUserCloudStorage({
                KVDataList: [{ key, value: String(value) }],
            });
        } catch (e) {
            console.warn('[Leaderboard] setScore failed:', e);
        }
    }

    /** 上报多项数据 */
    static setScores(data: Record<string, number>): void {
        try {
            const KVDataList = Object.entries(data).map(([key, value]) => ({
                key,
                value: String(value),
            }));
            tt.setUserCloudStorage({ KVDataList });
        } catch (e) {
            console.warn('[Leaderboard] setScores failed:', e);
        }
    }

    /** 获取好友排行（需要在开放数据域中处理） */
    static getFriendRanking(key: string): Promise<LeaderboardEntry[]> {
        return new Promise((resolve) => {
            try {
                tt.getFriendCloudStorage({
                    keyList: [key],
                    success: (res: any) => {
                        const entries: LeaderboardEntry[] = (res.data || [])
                            .map((item: any, index: number) => ({
                                openId: item.openId || '',
                                nickname: item.nickname || '旅行者',
                                avatarUrl: item.avatarUrl || '',
                                score: parseInt(item.KVDataList?.[0]?.value || '0', 10),
                                rank: index + 1,
                            }))
                            .sort((a: LeaderboardEntry, b: LeaderboardEntry) => b.score - a.score)
                            .map((entry: LeaderboardEntry, index: number) => ({ ...entry, rank: index + 1 }));
                        resolve(entries);
                    },
                    fail: () => resolve([]),
                });
            } catch (e) {
                resolve([]);
            }
        });
    }

    /** 对战结束后上报数据 */
    static reportFightResult(totalWins: number, bestWinStreak: number, bestCombo: number): void {
        this.setScores({
            totalWins,
            bestWinStreak,
            bestCombo,
        });
    }
}
