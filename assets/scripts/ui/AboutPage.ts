/**
 * AboutPage.ts - 关于页面
 * 展示游戏版本、制作团队、法律信息
 */

export interface AboutInfo {
    gameVersion: string;
    buildNumber: string;
    teamName: string;
    contactEmail: string;
    privacyPolicyUrl: string;
    userAgreementUrl: string;
    copyrightNotice: string;
    healthNotice: string;
}

export const ABOUT_INFO: AboutInfo = {
    gameVersion: '1.0.0',
    buildNumber: '001',
    teamName: '开发团队',
    contactEmail: 'support@example.com',
    privacyPolicyUrl: 'https://example.com/privacy',
    userAgreementUrl: 'https://example.com/terms',
    copyrightNotice: '© 2026 All Rights Reserved',
    healthNotice: '抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。',
};

export class AboutPage {
    private _info: AboutInfo;

    constructor(info: AboutInfo = ABOUT_INFO) {
        this._info = info;
    }

    getInfo(): AboutInfo {
        return { ...this._info };
    }

    getVersionString(): string {
        return `v${this._info.gameVersion} (${this._info.buildNumber})`;
    }
}
