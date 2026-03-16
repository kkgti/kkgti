/**
 * AttackLightState.ts - 轻击状态（1/2/3段）
 * 通过参数区分段数，共用 AttackState 基类逻辑
 */

import { AttackState } from './AttackState';
import { ATTACK_DATA } from '../../data/AttackConfig';
import { StateId } from './FighterStateTypes';

/** 轻击第1段 → 可链接第2段，HCC可取消到重击 */
export class AttackLight1State extends AttackState {
    constructor() {
        super(
            StateId.ATTACK_LIGHT_1,
            ATTACK_DATA.light_1,
            StateId.ATTACK_LIGHT_2,     // 下一段连招
            StateId.ATTACK_HEAVY,       // HCC 目标
        );
    }
}

/** 轻击第2段 → 可链接第3段，HCC可取消到重击 */
export class AttackLight2State extends AttackState {
    constructor() {
        super(
            StateId.ATTACK_LIGHT_2,
            ATTACK_DATA.light_2,
            StateId.ATTACK_LIGHT_3,
            StateId.ATTACK_HEAVY,
        );
    }
}

/** 轻击第3段（链终点，无下一段） */
export class AttackLight3State extends AttackState {
    constructor() {
        super(
            StateId.ATTACK_LIGHT_3,
            ATTACK_DATA.light_3,
            null,   // 无下一段
            null,   // 无HCC
        );
    }
}
