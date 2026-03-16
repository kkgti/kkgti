/**
 * HealthComponent 单元测试
 */
import { HealthComponent } from '../assets/scripts/fighter/components/HealthComponent';

function assert(condition: boolean, msg: string) { if (!condition) throw new Error(`FAIL: ${msg}`); }
function assertEq(a: any, b: any, msg: string) { assert(a === b, `${msg}: expected ${b}, got ${a}`); }
function assertClose(a: number, b: number, eps: number, msg: string) {
    assert(Math.abs(a - b) <= eps, `${msg}: expected ~${b}, got ${a}`);
}

const hp = new HealthComponent(200);

// 初始状态
assertEq(hp.currentHP, 200, 'initial HP');
assertEq(hp.maxHP, 200, 'max HP');
assert(!hp.isDead(), 'should not be dead');
assertClose(hp.getHPPercent(), 1.0, 0.01, 'HP percent');

// 基础伤害（combo count 1 = 无缩放）
const dmg1 = hp.takeDamage(30, 1, 0.08, 0.20);
assertEq(dmg1, 30, 'first hit no scaling');
assertEq(hp.currentHP, 170, 'HP after first hit');

// combo scaling: 第2次命中 → scaling = 1.0 - (2-1)*0.08 = 0.92
const dmg2 = hp.takeDamage(30, 2, 0.08, 0.20);
assertEq(dmg2, Math.round(30 * 0.92), 'second hit scaled');

// combo scaling: 第10次命中 → scaling = max(0.20, 1.0 - 9*0.08) = max(0.20, 0.28) = 0.28
hp.reset();
const dmg10 = hp.takeDamage(100, 10, 0.08, 0.20);
assertEq(dmg10, Math.round(100 * 0.28), 'tenth hit scaling');

// combo scaling: 第15次 → scaling = max(0.20, 1.0 - 14*0.08) = max(0.20, -0.12) = 0.20
hp.reset();
const dmg15 = hp.takeDamage(100, 15, 0.08, 0.20);
assertEq(dmg15, Math.round(100 * 0.20), 'fifteenth hit min scaling');

// 防御伤害不能击杀
hp.reset();
hp.takeDamage(199, 1, 0.08, 0.20); // HP = 1
const blockDmg = hp.takeBlockDamage(10);
assertEq(hp.currentHP, 1, 'block damage cant kill');
assert(!hp.isDead(), 'should not be dead from block');

// 普通伤害可以击杀
hp.takeDamage(5, 1, 0.08, 0.20);
assert(hp.isDead(), 'should be dead');
assertEq(hp.currentHP, 0, 'HP should be 0, not negative');

// heal
hp.reset();
hp.takeDamage(100, 1, 0.08, 0.20); // HP = 100
hp.heal(30);
assertEq(hp.currentHP, 130, 'healed to 130');
hp.heal(999);
assertEq(hp.currentHP, 200, 'heal capped at max');

// healPercent
hp.reset();
hp.takeDamage(100, 1, 0.08, 0.20); // HP = 100
hp.healPercent(0.25); // +50
assertEq(hp.currentHP, 150, 'healPercent 25%');

console.log('HealthComponent: All tests passed!');
