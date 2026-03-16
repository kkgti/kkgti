/**
 * DebugOverlay.ts - 战斗运行时调试面板
 * 实时显示双方角色的状态、位置、速度、动画信息
 * 按 F1 键切换显示/隐藏
 * 按 F2 键切换控制台日志（状态转换 + 动画播放）
 */

import {
    _decorator, Component, Node, Label, UITransform,
    Color, input, Input, EventKeyboard, KeyCode,
} from 'cc';
const { ccclass } = _decorator;

import { Fighter } from '../fighter/Fighter';
import { FighterRenderer } from './FighterRenderer';
import { SpriteSheetAnimator } from './SpriteSheetAnimator';

/** 调试信息结构 */
interface DebugInfo {
    state: string;
    prevState: string;
    posX: number;
    posY: number;
    velX: number;
    velY: number;
    inputX: number;
    inputY: number;
    grounded: boolean;
    facing: string;
    hp: number;
    animName: string;
    animPlaying: boolean;
    invincible: boolean;
    hitConfirmed: boolean;
}

@ccclass('DebugOverlay')
export class DebugOverlay extends Component {
    private _p1: Fighter | null = null;
    private _p2: Fighter | null = null;
    private _p1Label: Label | null = null;
    private _p2Label: Label | null = null;
    private _logLabel: Label | null = null;
    private _visible: boolean = false;
    private _consoleLog: boolean = false;
    private _root: Node | null = null;

    // 日志环形缓冲
    private _logBuffer: string[] = [];
    private static readonly MAX_LOG = 12;

    // 上次状态（用于检测变化并记录）
    private _lastP1State: string = '';
    private _lastP2State: string = '';
    private _lastP1Anim: string = '';
    private _lastP2Anim: string = '';

    // 帧计数
    private _frameCount: number = 0;

    init(p1: Fighter, p2: Fighter): void {
        this._p1 = p1;
        this._p2 = p2;
        this._buildUI();
        this._hookAnimationCallbacks();

        input.on(Input.EventType.KEY_DOWN, this._onKeyDown, this);
        if (this._root) this._root.active = this._visible;
    }

    private _buildUI(): void {
        const root = new Node('DebugRoot');
        root.layer = this.node.layer;
        this.node.addChild(root);
        this._root = root;

        // P1 信息 - 左上角
        this._p1Label = this._createLabel(root, 'P1Debug', -500, 320, Color.CYAN);
        // P2 信息 - 右上角
        this._p2Label = this._createLabel(root, 'P2Debug', 300, 320, Color.RED);
        // 日志 - 底部中央
        this._logLabel = this._createLabel(root, 'LogDebug', -400, -180, Color.YELLOW);
    }

    private _createLabel(parent: Node, name: string, x: number, y: number, color: Color): Label {
        const node = new Node(name);
        node.layer = parent.layer;
        parent.addChild(node);

        const ut = node.addComponent(UITransform);
        ut.setContentSize(450, 300);
        ut.setAnchorPoint(0, 1);

        const label = node.addComponent(Label);
        label.fontSize = 14;
        label.lineHeight = 16;
        label.color = color;
        label.overflow = Label.Overflow.NONE;
        label.horizontalAlign = Label.HorizontalAlign.LEFT;
        label.verticalAlign = Label.VerticalAlign.TOP;
        label.string = '';
        label.enableBold = true;

        node.setPosition(x, y, 0);
        return label;
    }

    private _hookAnimationCallbacks(): void {
        // 包装 Fighter.onPlayAnimation，在原有回调前插入日志
        if (this._p1) {
            const origP1 = this._p1.onPlayAnimation;
            this._p1.onPlayAnimation = (name: string) => {
                if (this._consoleLog && name !== this._lastP1Anim) {
                    this._log(`P1 动画: ${this._lastP1Anim} → ${name}`);
                    this._lastP1Anim = name;
                }
                if (origP1) origP1(name);
            };
        }
        // 注意：P2的onPlayAnimation 回调在 FighterRenderer.init 中被覆盖
        // 所以这个hook需要在 FighterRenderer.init 之后再次设置
        // 我们改为在 update 中检测变化
    }

    /** 重新挂钩（在 FighterRenderer.init 完成后调用） */
    rehookAfterRendererInit(): void {
        // FighterRenderer.init 会覆盖 onPlayAnimation，
        // 所以我们用 wrap 方式
        this._wrapPlayAnimation(this._p1, 'P1');
        this._wrapPlayAnimation(this._p2, 'P2');
    }

    private _wrapPlayAnimation(fighter: Fighter | null, tag: string): void {
        if (!fighter) return;
        const original = fighter.onPlayAnimation;
        fighter.onPlayAnimation = (name: string) => {
            if (this._consoleLog) {
                const lastAnim = tag === 'P1' ? this._lastP1Anim : this._lastP2Anim;
                if (name !== lastAnim) {
                    this._log(`${tag} playAnim: ${lastAnim} → ${name}`);
                    if (tag === 'P1') this._lastP1Anim = name;
                    else this._lastP2Anim = name;
                }
            }
            if (original) original(name);
        };
    }

    private _onKeyDown(event: EventKeyboard): void {
        if (event.keyCode === KeyCode.F1) {
            this._visible = !this._visible;
            if (this._root) this._root.active = this._visible;
            console.log(`[Debug] 面板 ${this._visible ? '显示' : '隐藏'}`);
        }
        if (event.keyCode === KeyCode.F2) {
            this._consoleLog = !this._consoleLog;
            console.log(`[Debug] 控制台日志 ${this._consoleLog ? '开启' : '关闭'}`);
        }
    }

    update(dt: number): void {
        if (!this._visible) return;
        this._frameCount++;

        // 每3帧更新一次文本（避免性能影响）
        if (this._frameCount % 3 !== 0) return;

        if (this._p1 && this._p1Label) {
            const info = this._getInfo(this._p1);
            this._p1Label.string = this._formatInfo('P1 (武士)', info);
            this._checkStateChange('P1', info.state, this._lastP1State);
            this._lastP1State = info.state;
        }

        if (this._p2 && this._p2Label) {
            const info = this._getInfo(this._p2);
            this._p2Label.string = this._formatInfo('P2 (恶魔)', info);
            this._checkStateChange('P2', info.state, this._lastP2State);
            this._lastP2State = info.state;
        }

        if (this._logLabel) {
            this._logLabel.string = this._logBuffer.join('\n');
        }
    }

    private _getInfo(f: Fighter): DebugInfo {
        const sm = f.stateMachine;
        const inp = f.getInput();
        return {
            state: sm.currentStateId,
            prevState: sm.previousStateId,
            posX: Math.round(f.position.x),
            posY: Math.round(f.position.y * 10) / 10,
            velX: Math.round(f.velocity.x),
            velY: Math.round(f.velocity.y),
            inputX: inp.moveX,
            inputY: inp.moveY,
            grounded: f.isGrounded,
            facing: f.facingRight ? 'R→' : '←L',
            hp: f.health.currentHP,
            animName: '',
            animPlaying: true,
            invincible: f.isInvincible,
            hitConfirmed: f.hitConfirmed,
        };
    }

    private _formatInfo(tag: string, info: DebugInfo): string {
        return `=== ${tag} ===
状态: ${info.state}
上个: ${info.prevState}
位置: (${info.posX}, ${info.posY})
速度: (${info.velX}, ${info.velY})
输入: mX=${info.inputX} mY=${info.inputY}
地面: ${info.grounded ? '是' : '否'}
朝向: ${info.facing}
HP: ${info.hp}
无敌: ${info.invincible ? '是' : '否'}`;
    }

    private _checkStateChange(tag: string, current: string, last: string): void {
        if (current !== last && last !== '') {
            this._log(`${tag} 状态: ${last} → ${current}`);
            if (this._consoleLog) {
                console.log(`[Debug] ${tag} 状态转换: ${last} → ${current}`);
            }
        }
    }

    private _log(msg: string): void {
        const time = (this._frameCount / 60).toFixed(1);
        this._logBuffer.push(`[${time}s] ${msg}`);
        if (this._logBuffer.length > DebugOverlay.MAX_LOG) {
            this._logBuffer.shift();
        }
    }

    onDestroy(): void {
        input.off(Input.EventType.KEY_DOWN, this._onKeyDown, this);
    }
}
