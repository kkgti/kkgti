/**
 * FightSceneController.ts - 对战场景 Cocos 组件
 * 桥接纯逻辑层与 Cocos 引擎，驱动 GameLoop
 */

import { _decorator, Component, Node, Label, input, Input, EventKeyboard, KeyCode } from 'cc';
const { ccclass, property } = _decorator;

import { GameLoop, LOGIC_DT } from '../core/GameLoop';
import { EventBus, GameEvents } from '../core/EventBus';
import { Fighter } from '../fighter/Fighter';
import { PlayerController } from '../fighter/PlayerController';
import { AIController } from '../fighter/AIController';
import { FightManager } from '../fight/FightManager';
import { CollisionSystem } from '../fight/CollisionSystem';
import { StageManager } from '../fight/StageManager';
import { HitStop } from '../vfx/HitStop';
import { ScreenShake } from '../vfx/ScreenShake';
import { DEFAULT_FIGHT_CONFIG } from '../data/FightConfig';
import { FighterRenderer } from './FighterRenderer';
import { HUDController } from './HUDController';
import { VFXController } from './VFXController';
import { InputController } from './InputController';
import { SceneTransition } from './SceneTransition';
import { AIDifficulty } from '../data/AILevelConfig';
import { PracticeModeManager } from '../fight/PracticeModeManager';
import { GameApp } from '../GameApp';
import { SAMURAI_ANIMS, DEMON_ANIMS } from '../data/CharacterAnimConfigs';
import { DebugOverlay } from './DebugOverlay';

@ccclass('FightSceneController')
export class FightSceneController extends Component {
    @property(Node) p1Node: Node = null!;
    @property(Node) p2Node: Node = null!;
    @property(Node) cameraNode: Node = null!;
    @property(HUDController) hud: HUDController = null!;
    @property(VFXController) vfx: VFXController = null!;

    /** InputController 由 SceneBuilder 注入 */
    inputCtrl: InputController | null = null;

    /** UI 面板引用，由 SceneBuilder 注入 */
    resultRoot: Node | null = null;
    resultTitle: Label | null = null;
    pauseRoot: Node | null = null;

    private _gameLoop: GameLoop = new GameLoop();
    private _p1: Fighter = null!;
    private _p2: Fighter = null!;
    private _playerController: PlayerController = null!;
    private _aiController: AIController = null!;
    private _fightManager: FightManager = null!;
    private _collisionSystem: CollisionSystem = null!;
    private _stageManager: StageManager = null!;
    private _hitStop: HitStop = new HitStop();
    private _screenShake: ScreenShake = new ScreenShake();
    private _p1Renderer: FighterRenderer = null!;
    private _p2Renderer: FighterRenderer = null!;
    private _practiceMode: PracticeModeManager | null = null;
    private _debugOverlay: DebugOverlay | null = null;
    private _fightMode: string = 'quick';
    private _ready: boolean = false;
    /** 临时隐藏P2，单独测试P1 */
    private _p2Hidden: boolean = true;

    // 键盘输入状态 (浏览器预览用)
    private _keysDown: Set<number> = new Set();
    /** 上一帧摇杆Y是否已经在上方（用于边沿检测） */
    private _lastJoystickUp: boolean = false;

    get fightManager(): FightManager { return this._fightManager; }
    get isPractice(): boolean { return this._fightMode === 'practice'; }

    start(): void {
        this._initFighters();
        this._initManagers();
        this._bindEvents();
        this._bindKeyboard();

        this._gameLoop.addLogicUpdate((dt: number) => this._logicUpdate(dt));
        this._gameLoop.addRenderUpdate((alpha: number) => this._renderUpdate(alpha));

        // 异步初始化渲染器，完成后开始对战
        this._initRenderers().then(() => {
            // 初始化调试面板（在渲染器之后，确保 onPlayAnimation 已绑定）
            this._initDebugOverlay();
            this._ready = true;
            this.startFight();
        });
    }

    update(dt: number): void {
        if (!this._ready) return;
        this._gameLoop.update(dt);
    }

    /** 开始对战 */
    startFight(): void {
        const startPos = this._stageManager.getStartPositions();
        this._p1.resetFull(startPos.p1X, 0, true);
        this._p2.resetFull(startPos.p2X, 0, false);

        if (this._p2Hidden) {
            // 隐藏P2节点，P1无对手（单独测试）
            this.p2Node.active = false;
            this._p1.opponent = null;
            this._p2.opponent = null;
        } else {
            this._p1.opponent = this._p2;
            this._p2.opponent = this._p1;
        }

        this._fightManager.startFight();
        this._collisionSystem.reset();
    }

    /** 暂停 */
    pauseFight(): void {
        this._fightManager.pause();
        this._gameLoop.pause();
    }

    /** 恢复 */
    resumeFight(): void {
        this._fightManager.resume();
        this._gameLoop.resume();
    }

    private _initFighters(): void {
        this._fightMode = SceneTransition.currentFightMode;
        this._p1 = new Fighter();
        this._p2 = new Fighter();
        this._playerController = new PlayerController();

        // 根据模式设置AI难度
        let difficulty = AIDifficulty.NORMAL;
        if (this._fightMode === 'practice') {
            difficulty = AIDifficulty.EASY;  // 练习模式用EASY而非PASSIVE，方便测试
            this._practiceMode = new PracticeModeManager();
            this._practiceMode.onResetAI = () => {
                this._p2.health.heal(this._p2.health.maxHP);
            };
        } else if (this._fightMode === 'ranked' && GameApp.rank) {
            difficulty = GameApp.rank.getAIDifficulty();
        }

        this._aiController = new AIController(difficulty);
        this._p1.setInputProvider(this._playerController);
        this._p2.setInputProvider(this._aiController);
    }

    private _initManagers(): void {
        this._stageManager = new StageManager();
        this._fightManager = new FightManager();

        // 回合重置回调：FightManager 内部调用
        this._fightManager.onRoundReset = () => {
            const startPos = this._stageManager.getStartPositions();
            this._p1.resetForRound(startPos.p1X, 0, true);
            this._p2.resetForRound(startPos.p2X, 0, false);
            this._collisionSystem.reset();
        };

        // HP 查询回调
        this._fightManager.getP1HP = () => this._p1.health.currentHP;
        this._fightManager.getP2HP = () => this._p2.health.currentHP;

        // 胜者回血回调
        this._fightManager.onWinnerHeal = (winner: 'p1' | 'p2', healPercent: number) => {
            const f = winner === 'p1' ? this._p1 : this._p2;
            f.health.heal(Math.floor(f.health.maxHP * healPercent));
        };

        // KO 慢动作时间缩放回调
        this._fightManager.onTimeScaleChange = (scale: number) => {
            this._gameLoop.timeScale = scale;
        };

        this._collisionSystem = new CollisionSystem(
            this._p1, this._p2,
            this._stageManager,
            this._fightManager,
            this._hitStop,
            this._screenShake,
        );
    }

    private async _initRenderers(): Promise<void> {
        this._p1Renderer = this.p1Node.getComponent(FighterRenderer) || this.p1Node.addComponent(FighterRenderer);
        this._p2Renderer = this.p2Node.getComponent(FighterRenderer) || this.p2Node.addComponent(FighterRenderer);
        await Promise.all([
            this._p1Renderer.init(this._p1, SAMURAI_ANIMS),
            this._p2Renderer.init(this._p2, DEMON_ANIMS),
        ]);
    }

    private _initDebugOverlay(): void {
        // 挂载到场景根节点（与 HUD 同级）
        this._debugOverlay = this.node.addComponent(DebugOverlay);
        this._debugOverlay.init(this._p1, this._p2);
        // 在 FighterRenderer.init 已覆盖 onPlayAnimation 后重新挂钩
        this._debugOverlay.rehookAfterRendererInit();
        // DebugOverlay 已初始化 — F1 切换显示
    }

    private _bindEvents(): void {
        const bus = EventBus.instance;
        // KO 慢动作现在由 FightManager.onTimeScaleChange 回调驱动，
        // 不再在此重复设置 timeScale，避免冲突。

        bus.on(GameEvents.ROUND_END, () => {
            // 可在此播放回合结束动画/音效
        });

        bus.on(GameEvents.FIGHT_END, (winner: string) => {
            this._gameLoop.pause();
            // 显示结算画面
            if (this.resultRoot) {
                this.resultRoot.active = true;
            }
            if (this.resultTitle) {
                this.resultTitle.string = winner === 'p1' ? '胜利!' : '失败…';
            }
        });
    }

    // ───── 键盘输入 (浏览器预览) ─────

    private _bindKeyboard(): void {
        input.on(Input.EventType.KEY_DOWN, this._onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this._onKeyUp, this);
    }

    private _onKeyDown(event: EventKeyboard): void {
        this._keysDown.add(event.keyCode);

        // 按钮类输入在按下瞬间触发（只触发一次，由 PlayerController.getInput 消费）
        const pc = this._playerController;
        switch (event.keyCode) {
            case KeyCode.KEY_W: case KeyCode.ARROW_UP: pc.btnJump = true; break;
            case KeyCode.KEY_J: pc.btnLight = true; break;
            case KeyCode.KEY_K: pc.btnHeavy = true; break;
            case KeyCode.KEY_L: pc.btnSpecial = true; break;
            case KeyCode.KEY_U: pc.btnThrow = true; break;
            case KeyCode.KEY_I: pc.btnDash = true; break;
        }
    }

    private _onKeyUp(event: EventKeyboard): void {
        this._keysDown.delete(event.keyCode);
    }

    // ───── 输入桥接 ─────

    private _bridgeInput(): void {
        const pc = this._playerController;

        // 优先键盘方向
        let kbX = 0, kbY = 0;
        if (this._keysDown.has(KeyCode.KEY_A) || this._keysDown.has(KeyCode.ARROW_LEFT)) kbX -= 1;
        if (this._keysDown.has(KeyCode.KEY_D) || this._keysDown.has(KeyCode.ARROW_RIGHT)) kbX += 1;
        if (this._keysDown.has(KeyCode.KEY_W) || this._keysDown.has(KeyCode.ARROW_UP)) kbY += 1;
        if (this._keysDown.has(KeyCode.KEY_S) || this._keysDown.has(KeyCode.ARROW_DOWN)) kbY -= 1;

        if (kbX !== 0 || kbY !== 0) {
            pc.joystickX = kbX;
            pc.joystickY = kbY;
        } else if (this.inputCtrl) {
            // 触摸摇杆输入
            const joy = this.inputCtrl.joystick;
            pc.joystickX = joy.outputX;
            pc.joystickY = joy.outputY;
            // 触摸摇杆跳跃：上推边沿触发
            const joystickUp = joy.outputY > 0.3;
            if (joystickUp && !this._lastJoystickUp) {
                pc.btnJump = true;
            }
            this._lastJoystickUp = joystickUp;
        } else {
            pc.joystickX = 0;
            pc.joystickY = 0;
        }

        // 触摸按钮输入 (与键盘 OR 合并)
        if (this.inputCtrl) {
            const btns = this.inputCtrl.buttons.consumeInput();
            pc.btnLight = pc.btnLight || btns.light;
            pc.btnHeavy = pc.btnHeavy || btns.heavy;
            pc.btnSpecial = pc.btnSpecial || btns.special;
            pc.btnThrow = pc.btnThrow || btns.throw;
            pc.btnDash = pc.btnDash || btns.dash;
        }
    }

    // ───── 逻辑/渲染更新 ─────

    private _logicUpdate(dt: number): void {
        if (this._hitStop.update()) return; // 顿帧中跳过逻辑

        // 桥接输入 → PlayerController
        this._bridgeInput();

        this._p1.logicUpdate(dt);
        if (!this._p2Hidden) {
            this._p2.logicUpdate(dt);
            this._collisionSystem.update();
        }

        // FightManager 始终更新（需要 INTRO→ROUND_ACTIVE 转换）
        this._fightManager.logicUpdate(dt);

        // 练习模式：锁定计时器不倒数（无限回合时间）
        if (this._practiceMode && this._fightManager.isActive()) {
            (this._fightManager as any)._roundTimer = 99;
        }

        // 练习模式额外逻辑：追踪帧数据
        if (this._practiceMode && !this._p2Hidden) {
            this._practiceMode.logicUpdate(
                dt,
                this._p1.stateMachine.currentStateId,
                this._p1.stateMachine.currentState?.frameCount ?? 0,
                this._p2.health.getHPPercent(),
            );
        }

        if (this.hud) {
            this.hud.syncFromLogic(this._p1, this._p2, this._fightManager);
        }
    }

    private _renderUpdate(alpha: number): void {
        this._p1Renderer.renderUpdate(alpha);
        if (!this._p2Hidden) {
            this._p2Renderer.renderUpdate(alpha);
        }

        // 震屏偏移
        this._screenShake.update(1 / 60);
        const sx = this._screenShake.offsetX;
        const sy = this._screenShake.offsetY;
        if (this.cameraNode && (sx !== 0 || sy !== 0)) {
            this.cameraNode.setPosition(sx, sy, 0);
        }
    }

    onDestroy(): void {
        input.off(Input.EventType.KEY_DOWN, this._onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this._onKeyUp, this);
    }
}
