/**
 * CharacterAnimConfigs.ts - 角色精灵动画配置
 * 定义每个角色的动画名→精灵表映射
 */

import { CharacterAnimConfig } from '../cocos/SpriteSheetAnimator';

const BASE_FPS = 12;

/** P1: 白发武士 (96×96 帧) */
export const SAMURAI_ANIMS: CharacterAnimConfig = {
    idle:           { path: 'textures/fighter/samurai/idle',           frameW: 96, frameH: 96, count: 10, fps: BASE_FPS,  loop: true },
    run:            { path: 'textures/fighter/samurai/run',            frameW: 96, frameH: 96, count: 16, fps: BASE_FPS,  loop: true },
    walk:           { path: 'textures/fighter/samurai/walk',           frameW: 96, frameH: 96, count: 12, fps: BASE_FPS,  loop: true },
    attack_light_1: { path: 'textures/fighter/samurai/attack1',        frameW: 96, frameH: 96, count: 7,  fps: 12,        loop: false },
    attack_light_2: { path: 'textures/fighter/samurai/attack2',        frameW: 96, frameH: 96, count: 7,  fps: 12,        loop: false },
    attack_light_3: { path: 'textures/fighter/samurai/attack3',        frameW: 96, frameH: 96, count: 6,  fps: 12,        loop: false },
    attack_heavy:   { path: 'textures/fighter/samurai/attack3',        frameW: 96, frameH: 96, count: 6,  fps: 10,        loop: false },
    attack_ex:      { path: 'textures/fighter/samurai/special_attack', frameW: 96, frameH: 96, count: 14, fps: 12,        loop: false },
    attack_super:   { path: 'textures/fighter/samurai/special_attack', frameW: 96, frameH: 96, count: 14, fps: 10,        loop: false },
    air_attack:     { path: 'textures/fighter/samurai/air_attack',     frameW: 96, frameH: 96, count: 6,  fps: 12,        loop: false },
    dash:           { path: 'textures/fighter/samurai/dash',           frameW: 96, frameH: 96, count: 8,  fps: 16,        loop: false },
    block:          { path: 'textures/fighter/samurai/defend',         frameW: 96, frameH: 96, count: 6,  fps: BASE_FPS,  loop: false },
    block_hit:      { path: 'textures/fighter/samurai/defend',         frameW: 96, frameH: 96, count: 6,  fps: 16,        loop: false },
    hurt:           { path: 'textures/fighter/samurai/hurt',           frameW: 96, frameH: 96, count: 4,  fps: BASE_FPS,  loop: false },
    death:          { path: 'textures/fighter/samurai/death',          frameW: 96, frameH: 96, count: 9,  fps: 10,        loop: false },
    jump_up:        { path: 'textures/fighter/samurai/jump_start',     frameW: 96, frameH: 96, count: 3,  fps: BASE_FPS,  loop: false },
    fall:           { path: 'textures/fighter/samurai/jump_fall',      frameW: 96, frameH: 96, count: 3,  fps: BASE_FPS,  loop: false },
    throw_attack:   { path: 'textures/fighter/samurai/throw',          frameW: 96, frameH: 96, count: 7,  fps: 14,        loop: false },
    // 状态别名 (多个状态可以映射到同一动画)
    guard_broken:   { path: 'textures/fighter/samurai/hurt',           frameW: 96, frameH: 96, count: 4,  fps: 10,        loop: false },
    knockdown:      { path: 'textures/fighter/samurai/hurt',           frameW: 96, frameH: 96, count: 4,  fps: 8,         loop: false },
    getup:          { path: 'textures/fighter/samurai/jump_start',     frameW: 96, frameH: 96, count: 3,  fps: BASE_FPS,  loop: false },
    landing:        { path: 'textures/fighter/samurai/jump_fall',      frameW: 96, frameH: 96, count: 3,  fps: BASE_FPS,  loop: false },
};

/** P2: 鬼武士 (108×108 帧) */
export const DEMON_ANIMS: CharacterAnimConfig = {
    idle:           { path: 'textures/fighter/demon/idle',        frameW: 108, frameH: 108, count: 7,  fps: BASE_FPS,  loop: true },
    run:            { path: 'textures/fighter/demon/run',         frameW: 108, frameH: 108, count: 9,  fps: BASE_FPS,  loop: true },
    walk:           { path: 'textures/fighter/demon/run',         frameW: 108, frameH: 108, count: 9,  fps: 8,         loop: true },
    attack_light_1: { path: 'textures/fighter/demon/attack1',     frameW: 108, frameH: 108, count: 8,  fps: 12,        loop: false },
    attack_light_2: { path: 'textures/fighter/demon/attack2',     frameW: 108, frameH: 108, count: 5,  fps: 12,        loop: false },
    attack_light_3: { path: 'textures/fighter/demon/attack3',     frameW: 108, frameH: 108, count: 8,  fps: 12,        loop: false },
    attack_heavy:   { path: 'textures/fighter/demon/attack3',     frameW: 108, frameH: 108, count: 8,  fps: 10,        loop: false },
    attack_ex:      { path: 'textures/fighter/demon/attack3',     frameW: 108, frameH: 108, count: 8,  fps: 12,        loop: false },
    attack_super:   { path: 'textures/fighter/demon/attack3',     frameW: 108, frameH: 108, count: 8,  fps: 10,        loop: false },
    air_attack:     { path: 'textures/fighter/demon/jump_attack', frameW: 108, frameH: 108, count: 14, fps: 12,        loop: false },
    dash:           { path: 'textures/fighter/demon/run',         frameW: 108, frameH: 108, count: 9,  fps: 20,        loop: false },
    block:          { path: 'textures/fighter/demon/defend',      frameW: 108, frameH: 108, count: 7,  fps: BASE_FPS,  loop: false },
    block_hit:      { path: 'textures/fighter/demon/defend',      frameW: 108, frameH: 108, count: 7,  fps: 16,        loop: false },
    hurt:           { path: 'textures/fighter/demon/hurt',        frameW: 108, frameH: 108, count: 4,  fps: BASE_FPS,  loop: false },
    death:          { path: 'textures/fighter/demon/death',       frameW: 108, frameH: 108, count: 30, fps: 14,        loop: false },
    jump_up:        { path: 'textures/fighter/demon/idle',        frameW: 108, frameH: 108, count: 7,  fps: BASE_FPS,  loop: false },
    fall:           { path: 'textures/fighter/demon/idle',        frameW: 108, frameH: 108, count: 7,  fps: BASE_FPS,  loop: false },
    throw_attack:   { path: 'textures/fighter/demon/attack1',     frameW: 108, frameH: 108, count: 8,  fps: 14,        loop: false },
    guard_broken:   { path: 'textures/fighter/demon/hurt',        frameW: 108, frameH: 108, count: 4,  fps: 10,        loop: false },
    knockdown:      { path: 'textures/fighter/demon/hurt',        frameW: 108, frameH: 108, count: 4,  fps: 8,         loop: false },
    getup:          { path: 'textures/fighter/demon/idle',        frameW: 108, frameH: 108, count: 7,  fps: BASE_FPS,  loop: false },
    landing:        { path: 'textures/fighter/demon/idle',        frameW: 108, frameH: 108, count: 7,  fps: BASE_FPS,  loop: false },
    shout:          { path: 'textures/fighter/demon/shout',       frameW: 108, frameH: 108, count: 20, fps: BASE_FPS,  loop: false },
};
