/**
 * TutorialSteps.ts - 新手教学步骤配置
 * 5关教学，循序渐进
 */

export interface TutorialStep {
    id: number;
    title: string;
    instruction: string;       // 屏幕上方的指导文字
    objective: string;         // 完成条件描述
    checkType: TutorialCheckType;
    checkParam: number;        // 检查参数（次数/时间等）
    highlightUI?: string[];    // 高亮提示的UI元素
    allowSkip: boolean;
    aiDifficulty: number;      // AI难度（0-1），教学中AI会配合
    tipText?: string;          // 底部小提示
}

export enum TutorialCheckType {
    MOVE_DISTANCE = 'move_distance',         // 移动一定距离
    PERFORM_ATTACK = 'perform_attack',       // 执行攻击N次
    PERFORM_COMBO = 'perform_combo',         // 完成连招（N hit）
    BLOCK_ATTACKS = 'block_attacks',         // 成功防御N次
    WIN_ROUND = 'win_round',                 // 赢得回合
}

export const TUTORIAL_STEPS: TutorialStep[] = [
    {
        id: 1,
        title: '移动与跳跃',
        instruction: '左侧摇杆控制移动，向上推跳跃',
        objective: '移动并跳跃3次',
        checkType: TutorialCheckType.MOVE_DISTANCE,
        checkParam: 200,
        highlightUI: ['joystick'],
        allowSkip: false,
        aiDifficulty: 0,
        tipText: '格斗游戏中，位置控制是最重要的基础',
    },
    {
        id: 2,
        title: '基础攻击',
        instruction: '点击轻攻击按钮进行攻击',
        objective: '用轻攻击命中对手3次',
        checkType: TutorialCheckType.PERFORM_ATTACK,
        checkParam: 3,
        highlightUI: ['btn_light'],
        allowSkip: false,
        aiDifficulty: 0.1,
        tipText: '轻攻击速度快，适合试探',
    },
    {
        id: 3,
        title: '连招入门',
        instruction: '连续按轻攻击可以打出连招！试试轻击×3→重击',
        objective: '完成一次4HIT以上的连招',
        checkType: TutorialCheckType.PERFORM_COMBO,
        checkParam: 4,
        highlightUI: ['btn_light', 'btn_heavy'],
        allowSkip: true,
        aiDifficulty: 0.15,
        tipText: '连招中按下重击可以打出更高伤害的终结技',
    },
    {
        id: 4,
        title: '防御与反击',
        instruction: '朝远离对手方向推摇杆可以防御。防御后趁对手硬直反击！',
        objective: '成功防御3次攻击',
        checkType: TutorialCheckType.BLOCK_ATTACKS,
        checkParam: 3,
        highlightUI: ['joystick'],
        allowSkip: true,
        aiDifficulty: 0.3,
        tipText: '防御不会永远有效——架势槽耗尽会被破防',
    },
    {
        id: 5,
        title: '实战演练',
        instruction: '运用所学技能击败对手！能量满时按必杀键释放超必杀！',
        objective: '赢得对战',
        checkType: TutorialCheckType.WIN_ROUND,
        checkParam: 1,
        highlightUI: ['btn_special'],
        allowSkip: true,
        aiDifficulty: 0.25,
        tipText: '被打时也会积累能量，逆境中超必杀是翻盘利器',
    },
];
