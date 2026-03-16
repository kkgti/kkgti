/**
 * CloudSync.ts - 云端同步
 * 换设备时从云端恢复进度，冲突策略：取 totalFights 更大的版本
 */

declare const tt: any;

import { LocalSaveData } from '../data/SaveData';

const CLOUD_SAVE_KEY = 'fight_game_cloud_save';

export class CloudSync {
    private _pendingReports: Array<{ openid: string, data: any }> = [];
    private static readonly MAX_PENDING = 20;

    /** 上传存档到云端 */
    async upload(saveData: LocalSaveData): Promise<boolean> {
        try {
            await new Promise<void>((resolve, reject) => {
                tt.setUserCloudStorage({
                    KVDataList: [{
                        key: CLOUD_SAVE_KEY,
                        value: JSON.stringify(saveData),
                    }],
                    success: () => resolve(),
                    fail: (err: any) => reject(err),
                });
            });
            return true;
        } catch (e) {
            console.warn('[CloudSync] Upload failed:', e);
            return false;
        }
    }

    /** 从云端下载存档 */
    async download(): Promise<LocalSaveData | null> {
        try {
            const res = await new Promise<any>((resolve, reject) => {
                tt.getUserCloudStorage({
                    keyList: [CLOUD_SAVE_KEY],
                    success: resolve,
                    fail: reject,
                });
            });

            const kvData = res?.KVDataList?.find((kv: any) => kv.key === CLOUD_SAVE_KEY);
            if (kvData && kvData.value) {
                return JSON.parse(kvData.value) as LocalSaveData;
            }
            return null;
        } catch (e) {
            console.warn('[CloudSync] Download failed:', e);
            return null;
        }
    }

    /**
     * 同步存档（本地与云端合并）
     * 冲突策略：取 totalFights 更大的版本
     */
    async sync(localData: LocalSaveData): Promise<LocalSaveData> {
        const cloudData = await this.download();
        if (!cloudData) {
            // 云端无存档，上传本地
            await this.upload(localData);
            return localData;
        }

        // 冲突解决：取 totalFights 更大的
        if (cloudData.totalFights > localData.totalFights) {
            return cloudData;
        } else {
            await this.upload(localData);
            return localData;
        }
    }

    /** 缓存排行榜上报数据（弱网时使用） */
    queueReport(openid: string, data: any): void {
        if (this._pendingReports.length >= CloudSync.MAX_PENDING) {
            this._pendingReports.shift(); // 丢弃最老的
        }
        this._pendingReports.push({ openid, data });
    }

    /** 重试上报缓存的数据 */
    async flushPendingReports(): Promise<number> {
        let sent = 0;
        const remaining: typeof this._pendingReports = [];

        for (const report of this._pendingReports) {
            try {
                // 实际项目中这里调用开发者服务器 API
                await this._sendToServer(report.openid, report.data);
                sent++;
            } catch {
                remaining.push(report);
            }
        }

        this._pendingReports = remaining;
        return sent;
    }

    private async _sendToServer(_openid: string, _data: any): Promise<void> {
        // TODO: 实际项目中替换为开发者服务器 API 调用
        // await fetch('https://your-server.com/api/report', { ... });
    }
}
