/**
 * TutorialManager.ts - 新手教学流程管理
 * 控制5关教学的推进、检查条件、跳过
 */

import { TUTORIAL_STEPS, TutorialStep, TutorialCheckType } from './TutorialSteps';
import { DouyinAnalytics } from '../platform/DouyinAnalytics';

export enum TutorialState {
    INACTIVE = 'inactive',
    SHOWING_INSTRUCTION = 'showing_instruction',
    IN_PROGRESS = 'in_progress',
    STEP_COMPLETE = 'step_complete',
    ALL_COMPLETE = 'all_complete',
}

export class TutorialManager {
    private _state: TutorialState = TutorialState.INACTIVE;
    private _currentStepIndex: number = 0;
    private _progressValue: number = 0;    // 当前步骤的进度

    /** UI 回调 */
    onStepStart: ((step: TutorialStep) => void) | null = null;
    onStepComplete: ((step: TutorialStep) => void) | null = null;
    onAllComplete: (() => void) | null = null;
    onProgressUpdate: ((current: number, target: number) => void) | null = null;

    get state(): TutorialState { return this._state; }
    get currentStep(): TutorialStep | null {
        return this._currentStepIndex < TUTORIAL_STEPS.length
            ? TUTORIAL_STEPS[this._currentStepIndex] : null;
    }
    get isActive(): boolean {
        return this._state !== TutorialState.INACTIVE && this._state !== TutorialState.ALL_COMPLETE;
    }

    /** 开始教学 */
    start(): void {
        this._currentStepIndex = 0;
        this._progressValue = 0;
        this._state = TutorialState.SHOWING_INSTRUCTION;
        this._startCurrentStep();
    }

    /** 用户确认指导文字后，开始当前步骤 */
    confirmInstruction(): void {
        if (this._state !== TutorialState.SHOWING_INSTRUCTION) return;
        this._state = TutorialState.IN_PROGRESS;
    }

    /** 跳过当前步骤 */
    skipStep(): void {
        const step = this.currentStep;
        if (!step || !step.allowSkip) return;

        DouyinAnalytics.tutorialStep(step.id, false, true);
        this._advanceToNextStep();
    }

    /** 跳过全部教学 */
    skipAll(): void {
        const step = this.currentStep;
        if (step) {
            DouyinAnalytics.tutorialStep(step.id, false, true);
        }
        this._state = TutorialState.ALL_COMPLETE;
        if (this.onAllComplete) this.onAllComplete();
    }

    // ---- 事件输入（由对战系统调用） ----

    /** 移动距离累加 */
    reportMoveDistance(distance: number): void {
        this._addProgress(TutorialCheckType.MOVE_DISTANCE, distance);
    }

    /** 攻击命中 */
    reportAttackHit(): void {
        this._addProgress(TutorialCheckType.PERFORM_ATTACK, 1);
    }

    /** 连招数更新 */
    reportComboCount(comboCount: number): void {
        const step = this.currentStep;
        if (!step || step.checkType !== TutorialCheckType.PERFORM_COMBO) return;
        if (this._state !== TutorialState.IN_PROGRESS) return;
        if (comboCount >= step.checkParam) {
            this._completeCurrentStep();
        }
    }

    /** 成功防御 */
    reportBlock(): void {
        this._addProgress(TutorialCheckType.BLOCK_ATTACKS, 1);
    }

    /** 赢得回合 */
    reportWin(): void {
        this._addProgress(TutorialCheckType.WIN_ROUND, 1);
    }

    // ---- 内部 ----

    private _addProgress(type: TutorialCheckType, amount: number): void {
        const step = this.currentStep;
        if (!step || step.checkType !== type) return;
        if (this._state !== TutorialState.IN_PROGRESS) return;

        this._progressValue += amount;
        if (this.onProgressUpdate) {
            this.onProgressUpdate(this._progressValue, step.checkParam);
        }

        if (this._progressValue >= step.checkParam) {
            this._completeCurrentStep();
        }
    }

    private _completeCurrentStep(): void {
        const step = this.currentStep;
        if (!step) return;

        this._state = TutorialState.STEP_COMPLETE;
        DouyinAnalytics.tutorialStep(step.id, true, false);
        if (this.onStepComplete) this.onStepComplete(step);

        // 短暂延迟后推进
        this._advanceToNextStep();
    }

    private _advanceToNextStep(): void {
        this._currentStepIndex++;
        this._progressValue = 0;

        if (this._currentStepIndex >= TUTORIAL_STEPS.length) {
            this._state = TutorialState.ALL_COMPLETE;
            if (this.onAllComplete) this.onAllComplete();
        } else {
            this._state = TutorialState.SHOWING_INSTRUCTION;
            this._startCurrentStep();
        }
    }

    private _startCurrentStep(): void {
        const step = this.currentStep;
        if (step && this.onStepStart) this.onStepStart(step);
    }
}
