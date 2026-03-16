/**
 * SceneBuilder.ts - 场景层级构建器
 * 以编程方式为每个场景创建完整节点层级结构。
 * 附加到空场景的 Canvas 节点上，在 onLoad 中调用对应的 build 方法即可。
 *
 * 设计分辨率: 1280×720 横屏, FIXED_WIDTH
 */

import {
    _decorator, Component, Node, Label, Sprite, ProgressBar,
    Button, UITransform, Widget, Layout, UIOpacity,
    Camera, Canvas, Color, Size, Vec3, SpriteFrame, view,
    ResolutionPolicy, Font, Texture2D,
} from 'cc';

const { ccclass, property } = _decorator;

import { FightSceneController } from './FightSceneController';
import { HUDController } from './HUDController';
import { VFXController } from './VFXController';
import { InputController } from './InputController';
import { SceneTransition } from './SceneTransition';
import { GameApp } from '../GameApp';

// ──────────────────────────────────────────────
// 辅助工具
// ──────────────────────────────────────────────

/** 父节点的 layer 值，在 SceneBuilder.onLoad 中从 Canvas 读取 */
let _parentLayer: number = 0;

/** 缓存的白色 SpriteFrame */
let _whiteSF: SpriteFrame | null = null;
function getWhiteSpriteFrame(): SpriteFrame {
    if (!_whiteSF) {
        try {
            const tex = new Texture2D();
            tex.reset({
                width: 2,
                height: 2,
                format: Texture2D.PixelFormat.RGBA8888,
            });
            const pixels = new Uint8Array(2 * 2 * 4);
            pixels.fill(255);
            tex.uploadData(pixels);

            _whiteSF = new SpriteFrame();
            _whiteSF.texture = tex;
        } catch (e) {
            console.error('[SceneBuilder] Failed to create white SF:', e);
            _whiteSF = new SpriteFrame();
        }
    }
    return _whiteSF;
}

/** 创建节点并设置名称和可选尺寸，layer 从 Canvas 继承 */
function createNode(name: string, width: number = 0, height: number = 0): Node {
    const node = new Node(name);
    node.layer = _parentLayer;
    if (width > 0 || height > 0) {
        const ut = node.addComponent(UITransform);
        ut.setContentSize(new Size(width, height));
    }
    return node;
}

/** 确保节点拥有 UITransform，返回该组件 */
function ensureUITransform(node: Node, w: number, h: number): UITransform {
    let ut = node.getComponent(UITransform);
    if (!ut) ut = node.addComponent(UITransform);
    ut.setContentSize(new Size(w, h));
    return ut;
}

/** 添加全屏 Widget (上下左右 = 0) */
function addFullScreenWidget(node: Node): Widget {
    const w = node.addComponent(Widget);
    w.isAlignTop = true;
    w.isAlignBottom = true;
    w.isAlignLeft = true;
    w.isAlignRight = true;
    w.top = 0;
    w.bottom = 0;
    w.left = 0;
    w.right = 0;
    return w;
}

/** 添加水平/垂直居中 Widget */
function addCenterWidget(node: Node): Widget {
    const w = node.addComponent(Widget);
    w.isAlignHorizontalCenter = true;
    w.isAlignVerticalCenter = true;
    w.horizontalCenter = 0;
    w.verticalCenter = 0;
    return w;
}

/** 创建纯色 Sprite 节点 (手动创建白色精灵帧 + color 染色) */
function createColorSprite(name: string, width: number, height: number, color: Color): Node {
    const node = createNode(name, width, height);
    const sp = node.addComponent(Sprite);
    sp.spriteFrame = getWhiteSpriteFrame();
    sp.color = color;
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    return node;
}

/** 创建 Label 节点 */
function createLabel(
    name: string,
    text: string,
    fontSize: number = 24,
    color: Color = Color.WHITE,
    width: number = 0,
    height: number = 0,
): Node {
    const node = createNode(name, width || 400, height || fontSize + 10);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 4;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.CLAMP;
    return node;
}

/** 创建按钮节点 (含 Label 子节点) */
function createButton(
    name: string,
    text: string,
    width: number = 200,
    height: number = 60,
    bgColor: Color = new Color(80, 80, 80, 220),
    textColor: Color = Color.WHITE,
): Node {
    const node = createColorSprite(name, width, height, bgColor);
    node.addComponent(Button);

    const labelNode = createLabel('Label', text, 24, textColor, width, height);
    node.addChild(labelNode);

    return node;
}

/** 创建进度条节点 (含 Background + Bar 子节点) */
function createProgressBar(
    name: string,
    width: number,
    height: number,
    bgColor: Color = new Color(40, 40, 40, 200),
    barColor: Color = new Color(50, 200, 50, 255),
): Node {
    const node = createNode(name, width, height);

    // Background
    const bg = createColorSprite('Background', width, height, bgColor);
    node.addChild(bg);

    // Bar (填充部分)
    const bar = createColorSprite('Bar', width, height, barColor);
    node.addChild(bar);

    const pb = node.addComponent(ProgressBar);
    pb.totalLength = width;
    pb.barSprite = bar.getComponent(Sprite)!;
    pb.mode = ProgressBar.Mode.HORIZONTAL;
    pb.progress = 1.0;

    return node;
}

// ──────────────────────────────────────────────
// SceneBuilder 主类
// ──────────────────────────────────────────────

@ccclass('SceneBuilder')
export class SceneBuilder extends Component {

    @property({ tooltip: '要构建的场景类型' })
    sceneType: string = 'launch'; // launch | fight | mainMenu | tutorial

    start(): void {
        // 设置设计分辨率
        view.setDesignResolutionSize(1280, 720, ResolutionPolicy.FIXED_WIDTH);

        // 从 Canvas 节点继承 layer，确保子节点与 Canvas 相机匹配
        _parentLayer = this.node.layer;

        switch (this.sceneType) {
            case 'launch':    this.buildLaunchScene();    break;
            case 'fight':     this.buildFightScene();     break;
            case 'mainMenu':  this.buildMainMenuScene();  break;
            case 'tutorial':  this.buildTutorialScene();  break;
        }
    }

    // ============================================================
    //  Launch Scene (启动/加载场景)
    // ============================================================

    /**
     * 构建 LaunchScene 层级：
     * Canvas (1280×720)
     * ├── GameApp
     * ├── LoadingBG (全屏黑底)
     * │   ├── HealthNotice (居中健康忠告)
     * │   ├── ProgressBar
     * │   └── LoadingText ("加载中...")
     * └── PrivacyDialogRoot (初始隐藏)
     *     ├── Mask (半透明遮罩)
     *     └── DialogBG
     *         ├── Title ("隐私政策")
     *         ├── Content (富文本)
     *         ├── AcceptBtn ("同意")
     *         └── RejectBtn ("拒绝")
     */
    buildLaunchScene(): void {
        const canvas = this.node;
        ensureUITransform(canvas, 1280, 720);
        // ---- GameApp 节点 (挂载主入口组件) ----
        const gameApp = createNode('GameApp');
        gameApp.addComponent(GameApp);
        canvas.addChild(gameApp);

        // ---- LoadingBG (全屏黑色) ----
        const loadingBG = createColorSprite('LoadingBG', 1280, 720, Color.BLACK);
        addFullScreenWidget(loadingBG);
        canvas.addChild(loadingBG);

        // 健康忠告
        const healthNotice = createLabel(
            'HealthNotice',
            '健康游戏忠告\n抵制不良游戏  拒绝盗版游戏\n注意自我保护  谨防受骗上当\n适度游戏益脑  沉迷游戏伤身\n合理安排时间  享受健康生活',
            20,
            new Color(200, 200, 200, 255),
            600,
            200,
        );
        const healthLabel = healthNotice.getComponent(Label)!;
        healthLabel.overflow = Label.Overflow.NONE;
        healthLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        addCenterWidget(healthNotice);
        loadingBG.addChild(healthNotice);

        // 进度条 (底部偏上)
        const progressBar = createProgressBar(
            'ProgressBar', 400, 8,
            new Color(60, 60, 60, 200),
            new Color(120, 200, 255, 255),
        );
        const pbWidget = progressBar.addComponent(Widget);
        pbWidget.isAlignBottom = true;
        pbWidget.isAlignHorizontalCenter = true;
        pbWidget.bottom = 80;
        pbWidget.horizontalCenter = 0;
        loadingBG.addChild(progressBar);

        // 加载文字 (进度条下方)
        const loadingText = createLabel(
            'LoadingText', '加载中...', 18,
            new Color(180, 180, 180, 255), 300, 30,
        );
        const ltWidget = loadingText.addComponent(Widget);
        ltWidget.isAlignBottom = true;
        ltWidget.isAlignHorizontalCenter = true;
        ltWidget.bottom = 50;
        ltWidget.horizontalCenter = 0;
        loadingBG.addChild(loadingText);

        // ---- PrivacyDialogRoot (初始隐藏) ----
        const privacyRoot = createNode('PrivacyDialogRoot');
        privacyRoot.active = false;
        ensureUITransform(privacyRoot, 1280, 720);
        addFullScreenWidget(privacyRoot);
        canvas.addChild(privacyRoot);

        // 半透明黑色遮罩
        const mask = createColorSprite('Mask', 1280, 720, new Color(0, 0, 0, 150));
        addFullScreenWidget(mask);
        privacyRoot.addChild(mask);

        // 对话框背景
        const dialogBG = createColorSprite('DialogBG', 500, 400, new Color(50, 50, 55, 245));
        addCenterWidget(dialogBG);
        privacyRoot.addChild(dialogBG);

        // 标题
        const title = createLabel('Title', '用户协议与隐私政策', 28, Color.WHITE, 460, 40);
        const titleWidget = title.addComponent(Widget);
        titleWidget.isAlignTop = true;
        titleWidget.isAlignHorizontalCenter = true;
        titleWidget.top = 20;
        titleWidget.horizontalCenter = 0;
        dialogBG.addChild(title);

        // 内容区域
        const content = createLabel(
            'Content',
            '欢迎来到格斗小游戏！\n\n在使用前，请阅读并同意\n《用户协议》和《隐私政策》\n\n我们将收集以下信息：\n· 设备标识符（用于登录）\n· 游戏数据（用于存档和排行榜）',
            18,
            new Color(200, 200, 200, 255),
            440,
            240,
        );
        const contentLabel = content.getComponent(Label)!;
        contentLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
        contentLabel.verticalAlign = Label.VerticalAlign.TOP;
        contentLabel.overflow = Label.Overflow.RESIZE_HEIGHT;
        addCenterWidget(content);
        dialogBG.addChild(content);

        // 按钮容器 (底部居中，水平排列)
        const btnContainer = createNode('ButtonContainer', 460, 60);
        const btnLayout = btnContainer.addComponent(Layout);
        btnLayout.type = Layout.Type.HORIZONTAL;
        btnLayout.spacingX = 40;
        btnLayout.resizeMode = Layout.ResizeMode.NONE;
        const btnWidget = btnContainer.addComponent(Widget);
        btnWidget.isAlignBottom = true;
        btnWidget.isAlignHorizontalCenter = true;
        btnWidget.bottom = 20;
        btnWidget.horizontalCenter = 0;
        dialogBG.addChild(btnContainer);

        // 同意按钮 (绿色)
        const acceptBtn = createButton('AcceptBtn', '同意', 160, 50, new Color(40, 160, 80, 240));
        btnContainer.addChild(acceptBtn);

        // 拒绝按钮 (灰色)
        const rejectBtn = createButton('RejectBtn', '拒绝', 160, 50, new Color(100, 100, 100, 220));
        btnContainer.addChild(rejectBtn);
    }

    // ============================================================
    //  Fight Scene (对战场景)
    // ============================================================

    /**
     * 构建 FightScene 层级 — 匹配 FightSceneController / HUDController /
     * VFXController / InputController 的 @property 需求：
     *
     * Canvas (1280×720)
     * ├── FightRoot (FightSceneController)
     * │   ├── StageLayer (背景/舞台)
     * │   │   └── StageBackground (Sprite)
     * │   ├── FighterLayer
     * │   │   ├── P1 (SpriteSheetAnimator + FighterRenderer)
     * │   │   └── P2 (SpriteSheetAnimator + FighterRenderer)
     * │   ├── VFXLayer (VFXController)
     * │   │   ├── EffectLayer
     * │   │   └── DamageLayer
     * │   └── CameraNode (Camera)
     * ├── HUD (HUDController)
     * │   ├── TopBar
     * │   │   ├── P1HPBar (ProgressBar)
     * │   │   ├── P1EnergyBar (ProgressBar)
     * │   │   ├── P1GuardBar (ProgressBar)
     * │   │   ├── TimerLabel (Label)
     * │   │   ├── P2HPBar (ProgressBar)
     * │   │   ├── P2EnergyBar (ProgressBar)
     * │   │   └── P2GuardBar (ProgressBar)
     * │   ├── RoundIndicators (Node)
     * │   ├── ComboLabel (Label)
     * │   ├── BannerLabel (Label)
     * │   └── PauseBtn (Button)
     * ├── InputLayer (InputController)
     * │   ├── JoystickArea (左半屏)
     * │   └── ButtonArea (右半屏)
     * ├── ResultRoot (initially inactive)
     * └── PauseRoot (initially inactive)
     */
    buildFightScene(): void {
        const canvas = this.node;
        ensureUITransform(canvas, 1280, 720);

        // =============== FightRoot ===============
        const fightRoot = createNode('FightRoot', 1280, 720);
        canvas.addChild(fightRoot);

        // -- 舞台背景 --
        const stageLayer = createNode('StageLayer', 1280, 720);
        fightRoot.addChild(stageLayer);

        const stageBG = createColorSprite('StageBackground', 1280, 720, new Color(30, 25, 40, 255));
        addFullScreenWidget(stageBG);
        stageLayer.addChild(stageBG);

        // 地面线 (视觉提示)
        const groundLine = createColorSprite('GroundLine', 1280, 2, new Color(80, 80, 100, 255));
        const glWidget = groundLine.addComponent(Widget);
        glWidget.isAlignBottom = true;
        glWidget.isAlignLeft = true;
        glWidget.isAlignRight = true;
        glWidget.bottom = 100;
        glWidget.left = 0;
        glWidget.right = 0;
        stageLayer.addChild(groundLine);

        // -- 角色层 --
        const fighterLayer = createNode('FighterLayer', 1280, 720);
        fightRoot.addChild(fighterLayer);

        // P1 角色节点 (Sprite由SpriteSheetAnimator动态创建)
        // 原始帧 96×96, 放大3倍到 288×288 使角色在画面中合适大小
        const p1Node = createNode('P1', 96, 96);
        p1Node.setScale(3, 3, 1);
        fighterLayer.addChild(p1Node);

        // P2 角色节点 (原始帧 108×108, 放大2.7倍使两角色视觉大小接近)
        const p2Node = createNode('P2', 108, 108);
        p2Node.setScale(2.7, 2.7, 1);
        fighterLayer.addChild(p2Node);

        // -- VFX 层 --
        const vfxNode = createNode('VFXLayer', 1280, 720);
        fightRoot.addChild(vfxNode);

        const effectLayer = createNode('EffectLayer', 1280, 720);
        vfxNode.addChild(effectLayer);

        const damageLayer = createNode('DamageLayer', 1280, 720);
        vfxNode.addChild(damageLayer);

        // 注意: 不创建额外 Camera，使用场景文件中已有的 Camera

        // =============== HUD ===============
        const hudNode = createNode('HUD', 1280, 720);
        addFullScreenWidget(hudNode);
        canvas.addChild(hudNode);

        // -- 顶部栏 --
        const topBar = createNode('TopBar', 1280, 100);
        const topWidget = topBar.addComponent(Widget);
        topWidget.isAlignTop = true;
        topWidget.isAlignLeft = true;
        topWidget.isAlignRight = true;
        topWidget.top = 0;
        topWidget.left = 0;
        topWidget.right = 0;
        hudNode.addChild(topBar);

        // P1 血条组 (左侧)
        const p1Bars = createNode('P1Bars', 400, 80);
        const p1BarsWidget = p1Bars.addComponent(Widget);
        p1BarsWidget.isAlignTop = true;
        p1BarsWidget.isAlignLeft = true;
        p1BarsWidget.top = 10;
        p1BarsWidget.left = 20;
        topBar.addChild(p1Bars);

        const p1Layout = p1Bars.addComponent(Layout);
        p1Layout.type = Layout.Type.VERTICAL;
        p1Layout.spacingY = 4;
        p1Layout.resizeMode = Layout.ResizeMode.NONE;

        const p1HPBar = createProgressBar('P1HPBar', 360, 18,
            new Color(60, 20, 20, 200), new Color(220, 50, 30, 255));
        p1Bars.addChild(p1HPBar);

        const p1EnergyBar = createProgressBar('P1EnergyBar', 280, 10,
            new Color(20, 20, 60, 200), new Color(50, 140, 255, 255));
        p1Bars.addChild(p1EnergyBar);

        const p1GuardBar = createProgressBar('P1GuardBar', 240, 8,
            new Color(40, 40, 20, 200), new Color(230, 200, 50, 255));
        p1Bars.addChild(p1GuardBar);

        // 计时器 (居中)
        const timerLabel = createLabel('TimerLabel', '99', 36, Color.WHITE, 80, 50);
        addCenterWidget(timerLabel);
        const timerTopWidget = timerLabel.getComponent(Widget)!;
        timerTopWidget.isAlignTop = true;
        timerTopWidget.isAlignVerticalCenter = false;
        timerTopWidget.top = 10;
        topBar.addChild(timerLabel);

        // P2 血条组 (右侧, 镜像)
        const p2Bars = createNode('P2Bars', 400, 80);
        const p2BarsWidget = p2Bars.addComponent(Widget);
        p2BarsWidget.isAlignTop = true;
        p2BarsWidget.isAlignRight = true;
        p2BarsWidget.top = 10;
        p2BarsWidget.right = 20;
        topBar.addChild(p2Bars);

        const p2Layout = p2Bars.addComponent(Layout);
        p2Layout.type = Layout.Type.VERTICAL;
        p2Layout.spacingY = 4;
        p2Layout.resizeMode = Layout.ResizeMode.NONE;

        const p2HPBar = createProgressBar('P2HPBar', 360, 18,
            new Color(60, 20, 20, 200), new Color(220, 50, 30, 255));
        p2Bars.addChild(p2HPBar);

        const p2EnergyBar = createProgressBar('P2EnergyBar', 280, 10,
            new Color(20, 20, 60, 200), new Color(50, 140, 255, 255));
        p2Bars.addChild(p2EnergyBar);

        const p2GuardBar = createProgressBar('P2GuardBar', 240, 8,
            new Color(40, 40, 20, 200), new Color(230, 200, 50, 255));
        p2Bars.addChild(p2GuardBar);

        // 回合指示器
        const roundIndicators = createNode('RoundIndicators', 120, 30);
        const riWidget = roundIndicators.addComponent(Widget);
        riWidget.isAlignTop = true;
        riWidget.isAlignHorizontalCenter = true;
        riWidget.top = 55;
        riWidget.horizontalCenter = 0;
        const riLayout = roundIndicators.addComponent(Layout);
        riLayout.type = Layout.Type.HORIZONTAL;
        riLayout.spacingX = 10;
        riLayout.resizeMode = Layout.ResizeMode.NONE;
        hudNode.addChild(roundIndicators);

        // 3 个回合点位占位
        for (let i = 0; i < 3; i++) {
            const dot = createColorSprite(`Round${i}`, 16, 16, new Color(100, 100, 100, 180));
            roundIndicators.addChild(dot);
        }

        // ComboLabel (左侧偏上，初始隐藏)
        const comboLabel = createLabel('ComboLabel', '', 32, new Color(255, 220, 50, 255), 200, 80);
        comboLabel.active = false;
        const comboWidget = comboLabel.addComponent(Widget);
        comboWidget.isAlignLeft = true;
        comboWidget.isAlignVerticalCenter = true;
        comboWidget.left = 40;
        comboWidget.verticalCenter = 40;
        hudNode.addChild(comboLabel);

        // BannerLabel (居中，初始隐藏)
        const bannerLabel = createLabel('BannerLabel', '', 48, Color.WHITE, 600, 80);
        bannerLabel.active = false;
        addCenterWidget(bannerLabel);
        hudNode.addChild(bannerLabel);

        // PauseBtn (右上角)
        const pauseBtn = createButton('PauseBtn', '| |', 50, 50, new Color(0, 0, 0, 100));
        const pauseWidget = pauseBtn.addComponent(Widget);
        pauseWidget.isAlignTop = true;
        pauseWidget.isAlignRight = true;
        pauseWidget.top = 10;
        pauseWidget.right = 10;
        hudNode.addChild(pauseBtn);

        // =============== InputLayer ===============
        const inputLayer = createNode('InputLayer', 1280, 720);
        addFullScreenWidget(inputLayer);
        canvas.addChild(inputLayer);

        // 摇杆区域 (左半屏)
        const joystickArea = createNode('JoystickArea', 640, 720);
        const jWidget = joystickArea.addComponent(Widget);
        jWidget.isAlignTop = true;
        jWidget.isAlignBottom = true;
        jWidget.isAlignLeft = true;
        jWidget.top = 0;
        jWidget.bottom = 0;
        jWidget.left = 0;
        inputLayer.addChild(joystickArea);

        // 摇杆底盘占位 (中心偏左下)
        const joystickBase = createColorSprite('JoystickBase', 140, 140, new Color(255, 255, 255, 40));
        joystickBase.setPosition(-140, -120, 0);
        joystickArea.addChild(joystickBase);

        const joystickKnob = createColorSprite('JoystickKnob', 60, 60, new Color(255, 255, 255, 100));
        joystickKnob.setPosition(-140, -120, 0);
        joystickArea.addChild(joystickKnob);

        // 按钮区域 (右半屏)
        const buttonArea = createNode('ButtonArea', 640, 720);
        const bWidget = buttonArea.addComponent(Widget);
        bWidget.isAlignTop = true;
        bWidget.isAlignBottom = true;
        bWidget.isAlignRight = true;
        bWidget.top = 0;
        bWidget.bottom = 0;
        bWidget.right = 0;
        inputLayer.addChild(buttonArea);

        // 技能按钮占位 (右下区域)
        const btnAnchor = createNode('SkillBtnAnchor', 300, 200);
        const baWidget = btnAnchor.addComponent(Widget);
        baWidget.isAlignBottom = true;
        baWidget.isAlignRight = true;
        baWidget.bottom = 30;
        baWidget.right = 30;
        buttonArea.addChild(btnAnchor);

        // 轻攻击
        const lightAtkBtn = createButton('LightAttackBtn', '轻', 80, 80, new Color(60, 140, 220, 200));
        lightAtkBtn.setPosition(-100, 0, 0);
        btnAnchor.addChild(lightAtkBtn);

        // 重攻击
        const heavyAtkBtn = createButton('HeavyAttackBtn', '重', 80, 80, new Color(220, 60, 60, 200));
        heavyAtkBtn.setPosition(0, 0, 0);
        btnAnchor.addChild(heavyAtkBtn);

        // 防御
        const guardBtn = createButton('GuardBtn', '防', 80, 80, new Color(60, 180, 80, 200));
        guardBtn.setPosition(100, 0, 0);
        btnAnchor.addChild(guardBtn);

        // 跳跃
        const jumpBtn = createButton('JumpBtn', '跳', 80, 80, new Color(200, 180, 50, 200));
        jumpBtn.setPosition(-50, 100, 0);
        btnAnchor.addChild(jumpBtn);

        // 冲刺
        const dashBtn = createButton('DashBtn', '冲', 70, 70, new Color(180, 100, 220, 200));
        dashBtn.setPosition(50, 100, 0);
        btnAnchor.addChild(dashBtn);

        // =============== ResultRoot (初始隐藏) ===============
        const resultRoot = createNode('ResultRoot', 1280, 720);
        resultRoot.active = false;
        addFullScreenWidget(resultRoot);
        canvas.addChild(resultRoot);

        const resultMask = createColorSprite('Mask', 1280, 720, new Color(0, 0, 0, 160));
        addFullScreenWidget(resultMask);
        resultRoot.addChild(resultMask);

        const resultPanel = createColorSprite('ResultPanel', 500, 400, new Color(40, 40, 50, 240));
        addCenterWidget(resultPanel);
        resultRoot.addChild(resultPanel);

        const resultTitle = createLabel('ResultTitle', '胜利!', 48, new Color(255, 220, 50), 400, 60);
        const rtWidget = resultTitle.addComponent(Widget);
        rtWidget.isAlignTop = true;
        rtWidget.isAlignHorizontalCenter = true;
        rtWidget.top = 30;
        rtWidget.horizontalCenter = 0;
        resultPanel.addChild(resultTitle);

        const statsLabel = createLabel('StatsLabel', '', 20, new Color(200, 200, 200), 400, 160);
        statsLabel.getComponent(Label)!.horizontalAlign = Label.HorizontalAlign.LEFT;
        addCenterWidget(statsLabel);
        resultPanel.addChild(statsLabel);

        // 结算按钮行
        const resultBtnRow = createNode('ResultBtnRow', 460, 60);
        const rbLayout = resultBtnRow.addComponent(Layout);
        rbLayout.type = Layout.Type.HORIZONTAL;
        rbLayout.spacingX = 20;
        rbLayout.resizeMode = Layout.ResizeMode.NONE;
        const rbWidget = resultBtnRow.addComponent(Widget);
        rbWidget.isAlignBottom = true;
        rbWidget.isAlignHorizontalCenter = true;
        rbWidget.bottom = 20;
        rbWidget.horizontalCenter = 0;
        resultPanel.addChild(resultBtnRow);

        resultBtnRow.addChild(createButton('RematchBtn', '再来一局', 140, 50, new Color(40, 160, 80, 240)));
        resultBtnRow.addChild(createButton('DoubleCoinsBtn', '双倍金币', 140, 50, new Color(200, 160, 30, 240)));
        resultBtnRow.addChild(createButton('BackMenuBtn', '返回', 100, 50, new Color(100, 100, 100, 220)));

        // =============== PauseRoot (初始隐藏) ===============
        const pauseRoot = createNode('PauseRoot', 1280, 720);
        pauseRoot.active = false;
        addFullScreenWidget(pauseRoot);
        canvas.addChild(pauseRoot);

        const pauseMask = createColorSprite('Mask', 1280, 720, new Color(0, 0, 0, 150));
        addFullScreenWidget(pauseMask);
        pauseRoot.addChild(pauseMask);

        const pausePanel = createColorSprite('PausePanel', 320, 360, new Color(40, 40, 50, 240));
        addCenterWidget(pausePanel);
        pauseRoot.addChild(pausePanel);

        const pauseTitle = createLabel('PauseTitle', '暂停', 32, Color.WHITE, 280, 40);
        const ptWidget = pauseTitle.addComponent(Widget);
        ptWidget.isAlignTop = true;
        ptWidget.isAlignHorizontalCenter = true;
        ptWidget.top = 20;
        ptWidget.horizontalCenter = 0;
        pausePanel.addChild(pauseTitle);

        // 暂停菜单按钮列表
        const pauseBtnList = createNode('PauseBtnList', 260, 260);
        const pblLayout = pauseBtnList.addComponent(Layout);
        pblLayout.type = Layout.Type.VERTICAL;
        pblLayout.spacingY = 10;
        pblLayout.resizeMode = Layout.ResizeMode.NONE;
        addCenterWidget(pauseBtnList);
        pausePanel.addChild(pauseBtnList);

        const pauseOptions = ['继续对战', '重新开始', '操作说明', '设置', '退出到主菜单'];
        for (const optText of pauseOptions) {
            const btn = createButton(`Btn_${optText}`, optText, 240, 44, new Color(70, 70, 80, 220));
            pauseBtnList.addChild(btn);
        }

        // =============== 挂载游戏逻辑组件 ===============
        // VFXController
        const vfxCtrl = vfxNode.addComponent(VFXController);
        vfxCtrl.effectLayer = effectLayer;
        vfxCtrl.damageLayer = damageLayer;

        // HUDController
        const hudCtrl = hudNode.addComponent(HUDController);
        hudCtrl.p1HPBar = p1HPBar.getComponent(ProgressBar)!;
        hudCtrl.p1EnergyBar = p1EnergyBar.getComponent(ProgressBar)!;
        hudCtrl.p1GuardBar = p1GuardBar.getComponent(ProgressBar)!;
        hudCtrl.p2HPBar = p2HPBar.getComponent(ProgressBar)!;
        hudCtrl.p2EnergyBar = p2EnergyBar.getComponent(ProgressBar)!;
        hudCtrl.p2GuardBar = p2GuardBar.getComponent(ProgressBar)!;
        hudCtrl.timerLabel = timerLabel.getComponent(Label)!;
        hudCtrl.comboLabel = comboLabel.getComponent(Label)!;
        hudCtrl.bannerLabel = bannerLabel.getComponent(Label)!;
        hudCtrl.roundIndicators = roundIndicators;

        // InputController
        const inputCtrl = inputLayer.addComponent(InputController);
        inputCtrl.joystickArea = joystickArea;
        inputCtrl.buttonArea = buttonArea;

        // FightSceneController (核心控制器)
        const fsc = fightRoot.addComponent(FightSceneController);
        fsc.p1Node = p1Node;
        fsc.p2Node = p2Node;
        fsc.cameraNode = fightRoot;  // 震屏偏移作用在 FightRoot 上
        fsc.hud = hudCtrl;
        fsc.vfx = vfxCtrl;
        fsc.inputCtrl = inputCtrl;

        // 暴露 UI 面板引用给 FightSceneController
        fsc.resultRoot = resultRoot;
        fsc.resultTitle = resultTitle.getComponent(Label)!;
        fsc.pauseRoot = pauseRoot;

        // =============== 按钮事件绑定 ===============

        // PauseBtn → 暂停并显示暂停菜单
        pauseBtn.on(Node.EventType.TOUCH_END, () => {
            fsc.pauseFight();
            pauseRoot.active = true;
        });

        // --- 暂停菜单按钮 ---
        const btnResume = pauseBtnList.getChildByName('Btn_继续对战');
        btnResume?.on(Node.EventType.TOUCH_END, () => {
            pauseRoot.active = false;
            fsc.resumeFight();
        });

        const btnRestart = pauseBtnList.getChildByName('Btn_重新开始');
        btnRestart?.on(Node.EventType.TOUCH_END, () => {
            pauseRoot.active = false;
            fsc.resumeFight();
            fsc.startFight();
        });

        const btnQuit = pauseBtnList.getChildByName('Btn_退出到主菜单');
        btnQuit?.on(Node.EventType.TOUCH_END, () => {
            pauseRoot.active = false;
            SceneTransition.goToMainMenu();
        });

        // --- 结算画面按钮 ---
        const rematchBtn = resultBtnRow.getChildByName('RematchBtn');
        rematchBtn?.on(Node.EventType.TOUCH_END, () => {
            resultRoot.active = false;
            fsc.resumeFight();
            fsc.startFight();
        });

        const backMenuBtn = resultBtnRow.getChildByName('BackMenuBtn');
        backMenuBtn?.on(Node.EventType.TOUCH_END, () => {
            resultRoot.active = false;
            SceneTransition.goToMainMenu();
        });
    }

    // ============================================================
    //  Main Menu Scene (主菜单场景)
    // ============================================================

    /**
     * 构建 MainMenuScene 层级：
     * Canvas (1280×720)
     * ├── BG (全屏水墨背景)
     * ├── TitleNode (游戏标题)
     * ├── CoinDisplay (金币显示)
     * ├── MenuButtons (中央按钮组)
     * │   ├── QuickFightBtn
     * │   ├── RankedBtn
     * │   └── PracticeBtn
     * ├── BottomBar (底部功能入口)
     * │   ├── DailyTaskBtn + RedDot
     * │   ├── LeaderboardBtn
     * │   ├── CollectionBtn
     * │   ├── AchievementBtn + RedDot
     * │   └── SettingsBtn
     * ├── RankInfo (段位信息)
     * └── LoginRewardPopup (初始隐藏)
     */
    buildMainMenuScene(): void {
        const canvas = this.node;
        ensureUITransform(canvas, 1280, 720);

        // ---- 背景 ----
        const bg = createColorSprite('BG', 1280, 720, new Color(20, 18, 30, 255));
        addFullScreenWidget(bg);
        canvas.addChild(bg);

        // ---- 标题 ----
        const titleNode = createLabel('TitleNode', '格斗小游戏', 56, new Color(255, 230, 180), 600, 80);
        const titleWidget = titleNode.addComponent(Widget);
        titleWidget.isAlignTop = true;
        titleWidget.isAlignHorizontalCenter = true;
        titleWidget.top = 60;
        titleWidget.horizontalCenter = 0;
        canvas.addChild(titleNode);

        // ---- 金币显示 (右上角) ----
        const coinDisplay = createNode('CoinDisplay', 180, 40);
        const coinBG = createColorSprite('CoinBG', 180, 40, new Color(0, 0, 0, 120));
        coinDisplay.addChild(coinBG);
        const coinLabel = createLabel('CoinLabel', '0', 22, new Color(255, 220, 80), 140, 40);
        coinLabel.getComponent(Label)!.horizontalAlign = Label.HorizontalAlign.RIGHT;
        coinDisplay.addChild(coinLabel);
        const coinWidget = coinDisplay.addComponent(Widget);
        coinWidget.isAlignTop = true;
        coinWidget.isAlignRight = true;
        coinWidget.top = 15;
        coinWidget.right = 20;
        canvas.addChild(coinDisplay);

        // ---- 段位信息 (标题下方) ----
        const rankInfo = createLabel('RankInfo', '', 20, new Color(200, 180, 140), 300, 30);
        const rankWidget = rankInfo.addComponent(Widget);
        rankWidget.isAlignTop = true;
        rankWidget.isAlignHorizontalCenter = true;
        rankWidget.top = 140;
        rankWidget.horizontalCenter = 0;
        canvas.addChild(rankInfo);

        // ---- 中央按钮组 ----
        const menuButtons = createNode('MenuButtons', 300, 340);
        addCenterWidget(menuButtons);
        const mbLayout = menuButtons.addComponent(Layout);
        mbLayout.type = Layout.Type.VERTICAL;
        mbLayout.spacingY = 50;
        mbLayout.resizeMode = Layout.ResizeMode.NONE;
        canvas.addChild(menuButtons);

        const quickFightBtn = createButton('QuickFightBtn', '快速对战', 260, 64, new Color(200, 50, 30, 240));
        menuButtons.addChild(quickFightBtn);

        const rankedBtn = createButton('RankedBtn', '排位挑战', 260, 64, new Color(50, 120, 200, 240));
        menuButtons.addChild(rankedBtn);

        const practiceBtn = createButton('PracticeBtn', '练习模式', 260, 64, new Color(80, 80, 90, 220));
        menuButtons.addChild(practiceBtn);

        // ---- 底部功能栏 ----
        const bottomBar = createNode('BottomBar', 800, 70);
        const bbWidget = bottomBar.addComponent(Widget);
        bbWidget.isAlignBottom = true;
        bbWidget.isAlignHorizontalCenter = true;
        bbWidget.bottom = 20;
        bbWidget.horizontalCenter = 0;
        const bbLayout = bottomBar.addComponent(Layout);
        bbLayout.type = Layout.Type.HORIZONTAL;
        bbLayout.spacingX = 30;
        bbLayout.resizeMode = Layout.ResizeMode.NONE;
        canvas.addChild(bottomBar);

        const bottomItems = [
            { name: 'DailyTaskBtn', label: '每日任务', hasRedDot: true },
            { name: 'LeaderboardBtn', label: '排行榜', hasRedDot: false },
            { name: 'CollectionBtn', label: '收藏', hasRedDot: false },
            { name: 'AchievementBtn', label: '成就', hasRedDot: true },
            { name: 'SettingsBtn', label: '设置', hasRedDot: false },
        ];

        for (const item of bottomItems) {
            const btn = createButton(item.name, item.label, 120, 56, new Color(60, 60, 70, 200), new Color(200, 200, 200));
            if (item.hasRedDot) {
                const redDot = createColorSprite('RedDot', 14, 14, new Color(255, 40, 40, 255));
                redDot.active = false; // 默认隐藏红点
                const rdWidget = redDot.addComponent(Widget);
                rdWidget.isAlignTop = true;
                rdWidget.isAlignRight = true;
                rdWidget.top = -4;
                rdWidget.right = -4;
                btn.addChild(redDot);
            }
            bottomBar.addChild(btn);
        }

        // ---- LoginRewardPopup (初始隐藏) ----
        const loginRewardPopup = createNode('LoginRewardPopup', 1280, 720);
        loginRewardPopup.active = false;
        addFullScreenWidget(loginRewardPopup);
        canvas.addChild(loginRewardPopup);

        const lrMask = createColorSprite('Mask', 1280, 720, new Color(0, 0, 0, 150));
        addFullScreenWidget(lrMask);
        loginRewardPopup.addChild(lrMask);

        const lrPanel = createColorSprite('Panel', 480, 340, new Color(45, 40, 55, 245));
        addCenterWidget(lrPanel);
        loginRewardPopup.addChild(lrPanel);

        const lrTitle = createLabel('Title', '每日登录奖励', 28, Color.WHITE, 400, 40);
        const lrtWidget = lrTitle.addComponent(Widget);
        lrtWidget.isAlignTop = true;
        lrtWidget.isAlignHorizontalCenter = true;
        lrtWidget.top = 20;
        lrtWidget.horizontalCenter = 0;
        lrPanel.addChild(lrTitle);

        // 7 天奖励格子
        const rewardGrid = createNode('RewardGrid', 440, 200);
        const rgLayout = rewardGrid.addComponent(Layout);
        rgLayout.type = Layout.Type.HORIZONTAL;
        rgLayout.spacingX = 8;
        rgLayout.resizeMode = Layout.ResizeMode.NONE;
        addCenterWidget(rewardGrid);
        lrPanel.addChild(rewardGrid);

        for (let i = 1; i <= 7; i++) {
            const cell = createColorSprite(`Day${i}`, 52, 70, new Color(70, 70, 80, 200));
            const dayLabel = createLabel('DayLabel', `第${i}天`, 14, new Color(180, 180, 180), 52, 20);
            const dayWidget = dayLabel.addComponent(Widget);
            dayWidget.isAlignBottom = true;
            dayWidget.isAlignHorizontalCenter = true;
            dayWidget.bottom = 2;
            dayWidget.horizontalCenter = 0;
            cell.addChild(dayLabel);
            rewardGrid.addChild(cell);
        }

        const claimBtn = createButton('ClaimBtn', '领取', 160, 50, new Color(40, 160, 80, 240));
        const cbWidget = claimBtn.addComponent(Widget);
        cbWidget.isAlignBottom = true;
        cbWidget.isAlignHorizontalCenter = true;
        cbWidget.bottom = 20;
        cbWidget.horizontalCenter = 0;
        lrPanel.addChild(claimBtn);

        // =============== 按钮点击事件 ===============
        // 使用辅助函数绑定按钮点击，确保触摸事件正确捕获
        const bindBtn = (btnNode: Node, cb: () => void) => {
            // 同时监听按钮节点和其子节点的触摸
            btnNode.on(Node.EventType.TOUCH_END, (evt: any) => {
                evt.propagationStopped = true;
                cb();
            });
            // 也在子Label上监听，防止Label拦截触摸
            for (const child of btnNode.children) {
                child.on(Node.EventType.TOUCH_END, (evt: any) => {
                    evt.propagationStopped = true;
                    cb();
                });
            }
        };
        bindBtn(quickFightBtn, () => {
            console.log('[MainMenu] Quick Fight clicked');
            SceneTransition.goToFight('quick');
        });
        bindBtn(rankedBtn, () => {
            console.log('[MainMenu] Ranked clicked');
            SceneTransition.goToFight('ranked');
        });
        bindBtn(practiceBtn, () => {
            console.log('[MainMenu] Practice clicked');
            SceneTransition.goToPractice();
        });
    }

    // ============================================================
    //  Tutorial Scene (教学场景)
    // ============================================================

    /**
     * 构建 TutorialScene 层级：
     * Canvas (1280×720)
     * ├── FightRoot (与对战场景相同结构，用于教学对战)
     * │   ├── StageLayer
     * │   ├── FighterLayer (P1 + P2)
     * │   ├── VFXLayer
     * │   └── CameraNode
     * ├── HUD (简化版: HP + Timer)
     * ├── InputLayer (摇杆 + 按钮，带高亮引导)
     * ├── TutorialOverlay (教学专用 UI 层)
     * │   ├── InstructionPanel (步骤说明面板)
     * │   │   ├── StepTitle (Label)
     * │   │   ├── StepDesc (Label)
     * │   │   ├── ConfirmBtn ("知道了")
     * │   │   └── SkipBtn ("跳过")
     * │   ├── HighlightMask (遮罩，高亮目标区域)
     * │   ├── ArrowIndicator (指向箭头)
     * │   ├── ProgressDots (步骤进度指示)
     * │   └── SkipAllBtn ("跳过全部")
     * └── CompletionPanel (初始隐藏，教学完成面板)
     */
    buildTutorialScene(): void {
        const canvas = this.node;
        ensureUITransform(canvas, 1280, 720);

        // =============== FightRoot (简化版对战区) ===============
        const fightRoot = createNode('FightRoot', 1280, 720);
        canvas.addChild(fightRoot);

        // 舞台
        const stageLayer = createNode('StageLayer', 1280, 720);
        fightRoot.addChild(stageLayer);
        const stageBG = createColorSprite('StageBackground', 1280, 720, new Color(30, 35, 50, 255));
        addFullScreenWidget(stageBG);
        stageLayer.addChild(stageBG);

        const groundLine = createColorSprite('GroundLine', 1280, 2, new Color(80, 80, 100, 255));
        const glWidget = groundLine.addComponent(Widget);
        glWidget.isAlignBottom = true;
        glWidget.isAlignLeft = true;
        glWidget.isAlignRight = true;
        glWidget.bottom = 100;
        glWidget.left = 0;
        glWidget.right = 0;
        stageLayer.addChild(groundLine);

        // 角色层
        const fighterLayer = createNode('FighterLayer', 1280, 720);
        fightRoot.addChild(fighterLayer);

        const p1Node = createNode('P1', 96, 96);
        p1Node.setScale(3, 3, 1);
        p1Node.setPosition(-200, -260, 0);
        fighterLayer.addChild(p1Node);

        const p2Node = createNode('P2', 108, 108);
        p2Node.setScale(2.7, 2.7, 1);
        p2Node.setPosition(200, -260, 0);
        fighterLayer.addChild(p2Node);

        // VFX 层
        const vfxNode = createNode('VFXLayer', 1280, 720);
        fightRoot.addChild(vfxNode);
        vfxNode.addChild(createNode('EffectLayer', 1280, 720));
        vfxNode.addChild(createNode('DamageLayer', 1280, 720));

        // 注意: 不创建额外 Camera，使用场景文件中已有的 Camera

        // =============== 简化版 HUD ===============
        const hudNode = createNode('HUD', 1280, 100);
        const hudWidget = hudNode.addComponent(Widget);
        hudWidget.isAlignTop = true;
        hudWidget.isAlignLeft = true;
        hudWidget.isAlignRight = true;
        hudWidget.top = 0;
        hudWidget.left = 0;
        hudWidget.right = 0;
        canvas.addChild(hudNode);

        const p1HPBar = createProgressBar('P1HPBar', 360, 18,
            new Color(60, 20, 20, 200), new Color(220, 50, 30, 255));
        const p1hpWidget = p1HPBar.addComponent(Widget);
        p1hpWidget.isAlignTop = true;
        p1hpWidget.isAlignLeft = true;
        p1hpWidget.top = 10;
        p1hpWidget.left = 20;
        hudNode.addChild(p1HPBar);

        const timerLabel = createLabel('TimerLabel', '99', 36, Color.WHITE, 80, 50);
        addCenterWidget(timerLabel);
        hudNode.addChild(timerLabel);

        const p2HPBar = createProgressBar('P2HPBar', 360, 18,
            new Color(60, 20, 20, 200), new Color(220, 50, 30, 255));
        const p2hpWidget = p2HPBar.addComponent(Widget);
        p2hpWidget.isAlignTop = true;
        p2hpWidget.isAlignRight = true;
        p2hpWidget.top = 10;
        p2hpWidget.right = 20;
        hudNode.addChild(p2HPBar);

        // =============== InputLayer ===============
        const inputLayer = createNode('InputLayer', 1280, 720);
        addFullScreenWidget(inputLayer);
        canvas.addChild(inputLayer);

        const joystickArea = createNode('JoystickArea', 640, 720);
        const jWidget = joystickArea.addComponent(Widget);
        jWidget.isAlignTop = true;
        jWidget.isAlignBottom = true;
        jWidget.isAlignLeft = true;
        jWidget.top = 0;
        jWidget.bottom = 0;
        jWidget.left = 0;
        inputLayer.addChild(joystickArea);

        const joystickBase = createColorSprite('JoystickBase', 140, 140, new Color(255, 255, 255, 40));
        joystickBase.setPosition(-140, -120, 0);
        joystickArea.addChild(joystickBase);

        const joystickKnob = createColorSprite('JoystickKnob', 60, 60, new Color(255, 255, 255, 100));
        joystickKnob.setPosition(-140, -120, 0);
        joystickArea.addChild(joystickKnob);

        const buttonArea = createNode('ButtonArea', 640, 720);
        const bWidget = buttonArea.addComponent(Widget);
        bWidget.isAlignTop = true;
        bWidget.isAlignBottom = true;
        bWidget.isAlignRight = true;
        bWidget.top = 0;
        bWidget.bottom = 0;
        bWidget.right = 0;
        inputLayer.addChild(buttonArea);

        const btnAnchor = createNode('SkillBtnAnchor', 300, 200);
        const baWidget = btnAnchor.addComponent(Widget);
        baWidget.isAlignBottom = true;
        baWidget.isAlignRight = true;
        baWidget.bottom = 30;
        baWidget.right = 30;
        buttonArea.addChild(btnAnchor);

        btnAnchor.addChild(createButton('LightAttackBtn', '轻', 80, 80, new Color(60, 140, 220, 200)));
        btnAnchor.children[0].setPosition(-100, 0, 0);

        btnAnchor.addChild(createButton('HeavyAttackBtn', '重', 80, 80, new Color(220, 60, 60, 200)));
        btnAnchor.children[1].setPosition(0, 0, 0);

        btnAnchor.addChild(createButton('GuardBtn', '防', 80, 80, new Color(60, 180, 80, 200)));
        btnAnchor.children[2].setPosition(100, 0, 0);

        btnAnchor.addChild(createButton('JumpBtn', '跳', 80, 80, new Color(200, 180, 50, 200)));
        btnAnchor.children[3].setPosition(-50, 100, 0);

        // =============== TutorialOverlay (教学层) ===============
        const tutorialOverlay = createNode('TutorialOverlay', 1280, 720);
        addFullScreenWidget(tutorialOverlay);
        canvas.addChild(tutorialOverlay);

        // 高亮遮罩 (四块黑色半透明拼接，中间镂空)
        const highlightMask = createNode('HighlightMask', 1280, 720);
        highlightMask.active = false;
        addFullScreenWidget(highlightMask);
        tutorialOverlay.addChild(highlightMask);

        // 使用一整块半透明遮罩占位，运行时根据目标区域动态调整
        const hlOverlay = createColorSprite('Overlay', 1280, 720, new Color(0, 0, 0, 140));
        addFullScreenWidget(hlOverlay);
        highlightMask.addChild(hlOverlay);

        // 箭头指示器 (占位，运行时动态定位)
        const arrowIndicator = createLabel('ArrowIndicator', '\u25BC', 40, new Color(255, 220, 50), 60, 60);
        arrowIndicator.active = false;
        tutorialOverlay.addChild(arrowIndicator);

        // 步骤说明面板 (底部居中)
        const instructionPanel = createColorSprite('InstructionPanel', 600, 140, new Color(20, 20, 30, 230));
        const ipWidget = instructionPanel.addComponent(Widget);
        ipWidget.isAlignBottom = true;
        ipWidget.isAlignHorizontalCenter = true;
        ipWidget.bottom = 100;
        ipWidget.horizontalCenter = 0;
        tutorialOverlay.addChild(instructionPanel);

        // 步骤标题
        const stepTitle = createLabel('StepTitle', '第 1 步: 移动', 26, Color.WHITE, 560, 36);
        stepTitle.getComponent(Label)!.horizontalAlign = Label.HorizontalAlign.LEFT;
        const stWidget = stepTitle.addComponent(Widget);
        stWidget.isAlignTop = true;
        stWidget.isAlignLeft = true;
        stWidget.top = 10;
        stWidget.left = 20;
        instructionPanel.addChild(stepTitle);

        // 步骤描述
        const stepDesc = createLabel(
            'StepDesc',
            '用左侧摇杆控制角色移动，试着来回走走吧！',
            20, new Color(200, 200, 200),
            560, 50,
        );
        stepDesc.getComponent(Label)!.horizontalAlign = Label.HorizontalAlign.LEFT;
        stepDesc.getComponent(Label)!.verticalAlign = Label.VerticalAlign.TOP;
        stepDesc.getComponent(Label)!.overflow = Label.Overflow.RESIZE_HEIGHT;
        const sdWidget = stepDesc.addComponent(Widget);
        sdWidget.isAlignTop = true;
        sdWidget.isAlignLeft = true;
        sdWidget.top = 50;
        sdWidget.left = 20;
        instructionPanel.addChild(stepDesc);

        // "知道了" 按钮
        const confirmBtn = createButton('ConfirmBtn', '知道了', 120, 40, new Color(40, 160, 80, 240));
        const cfWidget = confirmBtn.addComponent(Widget);
        cfWidget.isAlignBottom = true;
        cfWidget.isAlignRight = true;
        cfWidget.bottom = 10;
        cfWidget.right = 20;
        instructionPanel.addChild(confirmBtn);

        // "跳过" 按钮 (单步跳过)
        const skipBtn = createButton('SkipBtn', '跳过', 80, 40, new Color(100, 100, 100, 200));
        const skWidget = skipBtn.addComponent(Widget);
        skWidget.isAlignBottom = true;
        skWidget.isAlignRight = true;
        skWidget.bottom = 10;
        skWidget.right = 150;
        instructionPanel.addChild(skipBtn);

        // 步骤进度圆点
        const progressDots = createNode('ProgressDots', 200, 20);
        const pdLayout = progressDots.addComponent(Layout);
        pdLayout.type = Layout.Type.HORIZONTAL;
        pdLayout.spacingX = 12;
        pdLayout.resizeMode = Layout.ResizeMode.NONE;
        const pdWidget = progressDots.addComponent(Widget);
        pdWidget.isAlignBottom = true;
        pdWidget.isAlignHorizontalCenter = true;
        pdWidget.bottom = 70;
        pdWidget.horizontalCenter = 0;
        tutorialOverlay.addChild(progressDots);

        // 5 步对应 5 个点
        for (let i = 0; i < 5; i++) {
            const dot = createColorSprite(`Dot${i}`, 12, 12,
                i === 0 ? new Color(255, 220, 50, 255) : new Color(100, 100, 100, 180));
            progressDots.addChild(dot);
        }

        // "跳过全部" 按钮 (右上角)
        const skipAllBtn = createButton('SkipAllBtn', '跳过全部 >>', 140, 36, new Color(80, 80, 80, 180), new Color(180, 180, 180));
        const saWidget = skipAllBtn.addComponent(Widget);
        saWidget.isAlignTop = true;
        saWidget.isAlignRight = true;
        saWidget.top = 12;
        saWidget.right = 12;
        tutorialOverlay.addChild(skipAllBtn);

        // =============== CompletionPanel (教学完成，初始隐藏) ===============
        const completionPanel = createNode('CompletionPanel', 1280, 720);
        completionPanel.active = false;
        addFullScreenWidget(completionPanel);
        canvas.addChild(completionPanel);

        const cpMask = createColorSprite('Mask', 1280, 720, new Color(0, 0, 0, 160));
        addFullScreenWidget(cpMask);
        completionPanel.addChild(cpMask);

        const cpBox = createColorSprite('Box', 420, 260, new Color(40, 40, 55, 240));
        addCenterWidget(cpBox);
        completionPanel.addChild(cpBox);

        const cpTitle = createLabel('Title', '教学完成!', 36, new Color(255, 220, 50), 380, 50);
        const cptWidget = cpTitle.addComponent(Widget);
        cptWidget.isAlignTop = true;
        cptWidget.isAlignHorizontalCenter = true;
        cptWidget.top = 30;
        cptWidget.horizontalCenter = 0;
        cpBox.addChild(cpTitle);

        const cpDesc = createLabel(
            'Desc',
            '你已经掌握了基本操作，\n准备好开始真正的战斗了吗？',
            20, new Color(200, 200, 200),
            360, 60,
        );
        addCenterWidget(cpDesc);
        cpBox.addChild(cpDesc);

        const goFightBtn = createButton('GoFightBtn', '开始对战!', 200, 54, new Color(200, 50, 30, 240));
        const gfWidget = goFightBtn.addComponent(Widget);
        gfWidget.isAlignBottom = true;
        gfWidget.isAlignHorizontalCenter = true;
        gfWidget.bottom = 25;
        gfWidget.horizontalCenter = 0;
        cpBox.addChild(goFightBtn);

    }
}
