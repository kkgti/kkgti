/**
 * DeviceGrade.ts - 设备性能分级
 * 通过 tt.getSystemInfoSync() 判断设备等级，自动调整画质
 */

export enum DeviceLevel {
    LOW = 0,
    MID = 1,
    HIGH = 2,
}

export interface DeviceGradeConfig {
    level: DeviceLevel;
    targetRenderFPS: number;   // 渲染帧率目标
    particleScale: number;     // 粒子数量缩放
    enableAfterimage: boolean; // 是否启用残影
    enableScreenShake: boolean;
    textureQuality: 'low' | 'standard' | 'high';
}

const GRADE_CONFIGS: Record<DeviceLevel, DeviceGradeConfig> = {
    [DeviceLevel.HIGH]: {
        level: DeviceLevel.HIGH,
        targetRenderFPS: 60,
        particleScale: 1.0,
        enableAfterimage: true,
        enableScreenShake: true,
        textureQuality: 'high',
    },
    [DeviceLevel.MID]: {
        level: DeviceLevel.MID,
        targetRenderFPS: 60,
        particleScale: 0.5,
        enableAfterimage: true,
        enableScreenShake: true,
        textureQuality: 'standard',
    },
    [DeviceLevel.LOW]: {
        level: DeviceLevel.LOW,
        targetRenderFPS: 30,
        particleScale: 0.3,
        enableAfterimage: false,
        enableScreenShake: true,
        textureQuality: 'low',
    },
};

let _currentGrade: DeviceGradeConfig = GRADE_CONFIGS[DeviceLevel.MID];

/** 根据系统信息判定设备等级 */
export function detectDeviceGrade(systemInfo: { memorySize?: number; benchmarkLevel?: number }): DeviceGradeConfig {
    const memory = systemInfo.memorySize || 0;    // MB
    const benchmark = systemInfo.benchmarkLevel || 0;

    if (memory >= 6144 && benchmark >= 30) {
        _currentGrade = GRADE_CONFIGS[DeviceLevel.HIGH];
    } else if (memory >= 4096) {
        _currentGrade = GRADE_CONFIGS[DeviceLevel.MID];
    } else {
        _currentGrade = GRADE_CONFIGS[DeviceLevel.LOW];
    }

    return _currentGrade;
}

/** 获取当前设备等级配置 */
export function getDeviceGrade(): DeviceGradeConfig {
    return _currentGrade;
}
