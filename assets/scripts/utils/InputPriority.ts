/**
 * InputPriority.ts - 输入缓冲与优先级系统
 *
 * 格斗游戏核心：在攻击动画结束前 80ms 开启输入窗口，
 * 缓冲玩家输入，进入 combo_window 时消费最高优先级输入
 *
 * 优先级: SPECIAL > THROW > HEAVY > LIGHT
 */

/** 输入动作类型 */
export enum InputAction {
    NONE = 0,
    BLOCK = 1,
    JUMP = 2,
    DASH = 3,
    LIGHT = 10,
    HEAVY = 11,
    THROW = 12,
    SPECIAL = 13,
}

/** 输入缓冲窗口（毫秒） */
export const BUFFER_WINDOW = 80;

/** 攻击类输入的优先级映射（数值越大优先级越高） */
const ATTACK_PRIORITY: Record<number, number> = {
    [InputAction.LIGHT]: 1,
    [InputAction.HEAVY]: 2,
    [InputAction.THROW]: 3,
    [InputAction.SPECIAL]: 4,
};

interface BufferedInput {
    action: InputAction;
    timestamp: number;
}

export class InputBuffer {
    private buffer: BufferedInput[] = [];

    /** 缓冲一个输入 */
    bufferInput(action: InputAction, timestamp: number): void {
        // 不缓冲 NONE
        if (action === InputAction.NONE) return;

        this.buffer.push({ action, timestamp });

        // 限制缓冲区大小
        if (this.buffer.length > 8) {
            this.buffer.shift();
        }
    }

    /**
     * 消费缓冲区中最高优先级的攻击输入（80ms 窗口内）
     * @param currentTime 当前时间戳（ms）
     * @returns 最高优先级动作，无有效输入返回 NONE
     */
    consumeBuffer(currentTime: number): InputAction {
        // 过滤出窗口内的有效输入
        const validInputs = this.buffer.filter(
            b => (currentTime - b.timestamp) <= BUFFER_WINDOW
        );

        if (validInputs.length === 0) return InputAction.NONE;

        // 找最高优先级的攻击输入
        let bestAction = InputAction.NONE;
        let bestPriority = -1;

        for (const input of validInputs) {
            const priority = ATTACK_PRIORITY[input.action] ?? 0;
            if (priority > bestPriority) {
                bestPriority = priority;
                bestAction = input.action;
            }
        }

        // 消费后清空缓冲
        this.buffer.length = 0;
        return bestAction;
    }

    /**
     * 解决同帧多输入冲突
     * 规则：
     *   LIGHT + HEAVY → HEAVY
     *   LIGHT + THROW → THROW
     *   HEAVY + THROW → THROW
     *   Any + SPECIAL → SPECIAL
     */
    resolveSimultaneous(actions: InputAction[]): InputAction {
        if (actions.length === 0) return InputAction.NONE;
        if (actions.length === 1) return actions[0];

        let best = InputAction.NONE;
        let bestPriority = -1;

        for (const action of actions) {
            const priority = ATTACK_PRIORITY[action] ?? 0;
            if (priority > bestPriority) {
                bestPriority = priority;
                best = action;
            }
        }

        return best;
    }

    /** 清空缓冲区 */
    clear(): void {
        this.buffer.length = 0;
    }
}
