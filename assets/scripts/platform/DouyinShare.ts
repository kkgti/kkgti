/**
 * DouyinShare.ts - 分享 & 录屏
 */

declare const tt: any;

export class DouyinShare {
    private _recorder: any = null;

    /**
     * 分享对战结果
     * @param title 分享标题
     * @param imageUrl 分享图片URL
     */
    shareResult(title: string, imageUrl?: string): void {
        try {
            tt.shareAppMessage({
                title,
                imageUrl: imageUrl || '',
                query: '',
            });
        } catch (e) {
            console.warn('[DouyinShare] Share failed:', e);
        }
    }

    /** 初始化录屏管理器（自动录制最近15秒） */
    initRecorder(): void {
        try {
            this._recorder = tt.getGameRecorderManager();
            this._recorder.start({ duration: 15 });
        } catch (e) {
            console.warn('[DouyinShare] Recorder not available');
        }
    }

    /** 停止录屏并获取视频路径 */
    async stopAndGetVideo(): Promise<string | null> {
        if (!this._recorder) return null;
        try {
            return new Promise((resolve) => {
                this._recorder.onStop((res: any) => {
                    resolve(res?.videoPath || null);
                });
                this._recorder.stop();
            });
        } catch (e) {
            return null;
        }
    }
}
