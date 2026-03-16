/**
 * AudioManager.ts - 音频管理
 * BGM + SFX，支持音量控制和前后台暂停恢复
 */

declare const tt: any;

export enum SFXType {
    HIT_LIGHT = 'hit_light',
    HIT_HEAVY = 'hit_heavy',
    HIT_SUPER = 'hit_super',
    BLOCK = 'block',
    GUARD_BREAK = 'guard_break',
    THROW = 'throw',
    KO = 'ko',
    ROUND_START = 'round_start',
    UI_CLICK = 'ui_click',
    UI_CONFIRM = 'ui_confirm',
    COIN_GET = 'coin_get',
    ACHIEVEMENT = 'achievement',
}

export class AudioManager {
    private _bgmVolume: number = 1.0;
    private _sfxVolume: number = 1.0;
    private _bgmAudio: any = null;
    private _currentBGM: string = '';
    private _sfxPool: Map<string, any[]> = new Map();
    private _bgmPaused: boolean = false;

    private static readonly MAX_SFX_POOL = 4; // 同类音效最大并发数

    get bgmVolume(): number { return this._bgmVolume; }
    get sfxVolume(): number { return this._sfxVolume; }

    setBGMVolume(vol: number): void {
        this._bgmVolume = Math.max(0, Math.min(1, vol));
        if (this._bgmAudio) {
            this._bgmAudio.volume = this._bgmVolume;
        }
    }

    setSFXVolume(vol: number): void {
        this._sfxVolume = Math.max(0, Math.min(1, vol));
    }

    /** 播放 BGM（循环） */
    playBGM(path: string): void {
        if (this._currentBGM === path && this._bgmAudio && !this._bgmPaused) return;

        this.stopBGM();
        try {
            this._bgmAudio = tt.createInnerAudioContext();
            this._bgmAudio.src = path;
            this._bgmAudio.loop = true;
            this._bgmAudio.volume = this._bgmVolume;
            this._bgmAudio.play();
            this._currentBGM = path;
            this._bgmPaused = false;
        } catch (e) {
            console.warn('[AudioManager] playBGM failed:', e);
        }
    }

    stopBGM(): void {
        if (this._bgmAudio) {
            try {
                this._bgmAudio.stop();
                this._bgmAudio.destroy();
            } catch (_) {}
            this._bgmAudio = null;
            this._currentBGM = '';
        }
    }

    pauseBGM(): void {
        if (this._bgmAudio && !this._bgmPaused) {
            try { this._bgmAudio.pause(); } catch (_) {}
            this._bgmPaused = true;
        }
    }

    resumeBGM(): void {
        if (this._bgmAudio && this._bgmPaused) {
            try { this._bgmAudio.play(); } catch (_) {}
            this._bgmPaused = false;
        }
    }

    /** 播放音效（短音频，不循环） */
    playSFX(path: string): void {
        if (this._sfxVolume <= 0) return;

        try {
            // 简单对象池
            let pool = this._sfxPool.get(path);
            if (!pool) {
                pool = [];
                this._sfxPool.set(path, pool);
            }

            // 找空闲的 audio 实例
            let audio = pool.find((a: any) => a._idle);
            if (!audio && pool.length < AudioManager.MAX_SFX_POOL) {
                audio = tt.createInnerAudioContext();
                audio.src = path;
                audio._idle = true;
                audio.onEnded(() => { audio._idle = true; });
                pool.push(audio);
            }

            if (audio) {
                audio._idle = false;
                audio.volume = this._sfxVolume;
                audio.seek(0);
                audio.play();
            }
        } catch (e) {
            // 非抖音环境
        }
    }

    /** 释放所有音效资源 */
    releaseAll(): void {
        this.stopBGM();
        for (const pool of this._sfxPool.values()) {
            for (const audio of pool) {
                try { audio.destroy(); } catch (_) {}
            }
        }
        this._sfxPool.clear();
    }
}
