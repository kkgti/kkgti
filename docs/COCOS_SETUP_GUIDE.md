# Cocos Creator 项目搭建指南

## 1. 在 Cocos Dashboard 中创建项目

1. 打开 Cocos Dashboard
2. 选择 **导入项目** → 选择 `C:\Users\admin\Desktop\抖音格斗小游戏` 目录
3. 引擎版本选择 **3.8.x**（推荐 3.8.5）
4. 等待编辑器打开并自动生成 `library/`、`temp/`、`local/` 等目录

## 2. 项目设置

打开后在编辑器中配置：

### 项目设置 (Project → Project Settings)
- **设计分辨率**: 1280 × 720
- **适配策略**: FIXED_WIDTH（宽度适配）
- **设备方向**: 横屏 (Landscape)

### 构建设置 (Project → Build)
- **平台**: 抖音小游戏 (ByteDance Mini Game)
- **首包上限**: 4MB
- **远程资源URL**: 配置 CDN 地址（开发阶段可留空）

## 3. 创建场景文件

需要创建 **4 个场景**，放在 `assets/scenes/` 目录下：

所有场景使用统一的 `SceneBuilder` 组件，通过 `sceneType` 属性区分。

### 场景一：LaunchScene（启动场景）
1. 在 `assets/scenes/` 右键 → **创建 → Scene** → 命名 `LaunchScene`
2. 双击打开场景
3. 选中 Canvas 节点
4. 在属性检查器底部点击 **添加组件** → 搜索 `SceneBuilder` → 添加
5. 将 `sceneType` 属性设为 `launch`
6. 场景运行时会自动搭建完整启动界面（含 GameApp 组件）

### 场景二：MainMenuScene（主菜单）
1. 创建 Scene → `MainMenuScene`
2. Canvas 添加 `SceneBuilder` 组件 → `sceneType` = `mainMenu`

### 场景三：FightScene（对战场景）
1. 创建 Scene → `FightScene`
2. Canvas 添加 `SceneBuilder` 组件 → `sceneType` = `fight`
3. 自动挂载: FightSceneController + HUDController + VFXController + InputController

### 场景四：TutorialScene（教学场景）
1. 创建 Scene → `TutorialScene`
2. Canvas 添加 `SceneBuilder` 组件 → `sceneType` = `tutorial`

### 注册场景到构建
- **Project → Project Settings → Scenes**
- 添加所有 4 个场景
- 将 `LaunchScene` 设为**启动场景**（拖到第一位）

## 4. 资源准备

### 必须的美术资源
项目使用程序化颜色块作为占位，可直接运行。后续替换真实美术：

```
assets/resources/
├── textures/
│   ├── ui/           ← 按钮/HUD 精灵图
│   │   ├── btn_normal.png
│   │   ├── btn_pressed.png
│   │   ├── hp_bar_fill.png
│   │   ├── energy_bar_fill.png
│   │   ├── joystick_outer.png
│   │   └── joystick_inner.png
│   └── fighter/      ← 角色贴图
│       ├── fighter_idle.png
│       └── ...
├── spine/            ← 骨骼动画（推荐）
│   ├── fighter.json
│   ├── fighter.atlas
│   └── fighter.png
├── audio/
│   ├── bgm_menu.mp3
│   ├── bgm_fight.mp3
│   ├── hit_light.mp3
│   ├── hit_heavy.mp3
│   └── ...
└── prefabs/          ← 预制体（后续可从场景节点生成）
```

### 角色动画方案

**方案A：Spine 骨骼动画（推荐）**
- 将 Spine 导出的 `.json` + `.atlas` + `.png` 放入 `assets/resources/spine/`
- 在 P1/P2 节点上添加 `sp.Skeleton` 组件替代 `Animation`

**方案B：帧动画图集**
- 准备各状态的帧动画精灵图
- 在编辑器中为 P1/P2 创建 `AnimationClip`
- 动画名需要匹配代码中的状态名（idle, run, jump_up, attack_light_1 等）

## 5. 运行测试

1. 在编辑器中打开 `LaunchScene`
2. 点击顶部 **▶ Play** 按钮
3. 启动流程：Loading → 隐私弹窗 → 登录 → 初始化 → 教学/主菜单
4. 对战场景：按钮已有交互区域，逻辑帧已在运行

## 6. 抖音平台构建

1. **Project → Build** → 选择 "ByteDance Mini Game"
2. 配置：
   - App ID: 在抖音开放平台申请
   - 远程资源 URL: CDN 地址
3. **构建 → 运行**
4. 在抖音开发者工具中预览

## 7. 场景节点树参考

### FightScene 完整节点树
```
Canvas [FightSceneBuilder, FightSceneController]
├── MainCamera [Camera]
├── Background [Sprite: 深蓝灰]
├── StageLayer
│   ├── P1 [Animation, FighterRenderer] @ (320, 100)
│   ├── P2 [Animation, FighterRenderer] @ (960, 100)
│   └── Ground [Sprite] @ (640, 98)
├── EffectLayer
├── DamageLayer
├── HUD [HUDController]
│   ├── P1HP [ProgressBar] @ 左上
│   ├── P1Guard [ProgressBar]
│   ├── P1Energy [ProgressBar]
│   ├── P2HP [ProgressBar] @ 右上
│   ├── P2Guard [ProgressBar]
│   ├── P2Energy [ProgressBar]
│   ├── Timer [Label: 48px] @ 顶部居中
│   ├── RoundInfo [Label: 20px]
│   ├── ComboDisplay [Label: 36px, 隐藏]
│   ├── BannerText [Label: 64px, 隐藏]
│   ├── RoundIndicators
│   └── PauseBtn [Button]
├── InputLayer [InputController]
│   ├── JoystickArea @ 左半屏
│   │   ├── JoystickOuter [Sprite: 120px]
│   │   └── JoystickInner [Sprite: 50px]
│   └── ButtonArea @ 右半屏
│       ├── LightBtn [64px, 蓝]
│       ├── HeavyBtn [64px, 红]
│       ├── SpecialBtn [64px, 黄]
│       ├── ThrowBtn [52px, 紫]
│       └── DashBtn [52px, 绿]
├── VFXController [VFXController]
└── PauseMenu [隐藏]
    ├── PauseOverlay [Sprite: 半透明黑]
    ├── ResumeBtn [Button: "继续"]
    └── QuitBtn [Button: "退出"]
```
